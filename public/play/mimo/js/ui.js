// Interface minimale. En haut : niveau (gauche), jour + soleil/lune, accélérer ; pièces (droite).
// En bas : Lieux, Activités, Inventaire, Boutique. Aucun objectif imposé : seulement de courtes indications, une fois.
// Un seul message à la fois, une seule bulle, jamais de textes superposés. Le reste passe par la scène et par Mimo.
import { ICON } from './icons.js';
import { SHOP, byId, GAMES, ROOMS, roomById, UPGRADES, dayInfo, hourOf, isNight, moodOf, levelOf, levelProg, levelNeed } from './data.js';
import { audio } from './audio.js';
import { setHaptics } from './haptics.js';
import { drawPreview, initCanvas } from './previews.js';
import { fmt, clamp, rand } from './util.js';

const $ = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const RCOL = { chambre: '#ff7aa2', sport: '#4a8dff', atelier: '#e0903a', usine: '#2fae8a' };

export class UI {
  init(G) {
    this.G = G; const root = document.getElementById('ui'); this.root = root; root.innerHTML = ''; this.q = []; this.cq = []; this.pdown = false; this.tab = 'tout';
    this.topEl = $(`<div class="hud"><div class="hl"><button class="lvl" aria-label="Niveau et journal"><svg class="arc" viewBox="0 0 40 40"><circle cx="20" cy="20" r="17"/><circle class="fg" cx="20" cy="20" r="17"/></svg><b class="lv">1</b><small>niv.</small></button>
      <button class="dayp" aria-label="Journal"><span class="clock"><svg class="arc" viewBox="0 0 40 40"><circle cx="20" cy="20" r="17"/><circle class="fg" cx="20" cy="20" r="17"/></svg><span class="ci"></span></span><b class="dn">Jour 1</b></button>
      <button class="ffb" aria-label="Accélérer le temps">${ICON.ff}</button></div>
      <div class="hr"><button class="pts" aria-label="Boutique"><span class="star coin">${ICON.coin}</span><b class="pv">0</b></button></div></div>`);
    this.lane = $('<div class="lane" aria-live="polite"></div>'); this.fxl = $('<div class="fxl"></div>'); this.bubble = $('<div class="bubble"><span></span></div>'); this.dreamEl = $('<div class="dream"></div>');
    this.combo_ = $('<div class="combo"><b></b><i></i></div>'); this.center = $('<div class="center"></div>'); this.hintEl = $('<div class="hint"></div>'); this.fadeEl = $('<div class="fade"><b>Z z z…</b></div>');
    this.bar = $('<div class="rbar"></div>');
    this.places = $(`<div class="places hidden">${ROOMS.map((r) => `<button data-room="${r.id}" style="--c:${RCOL[r.id]}"><span class="ic">${ICON[r.icon]}</span><span class="lb">${r.name}</span><i class="n"></i></button>`).join('')}</div>`);
    this.dock = $(`<nav class="dock"><button data-k="places"><span class="ic">${ICON.places}</span><span class="lb">Lieux</span><i class="cur"></i></button><button data-k="acts"><span class="ic">${ICON.arcade}</span><span class="lb">Activités</span><i class="dot"></i></button><button data-k="inv"><span class="ic">${ICON.inv}</span><span class="lb">Inventaire</span><i class="dot"></i></button><button data-k="shop" class="shopb"><span class="ic">${ICON.bag}</span><span class="lb">Boutique</span><i class="dot"></i></button></nav>`);
    this.mhud = $(`<div class="mhud hidden"><div class="mtop"><button class="quit" aria-label="Arrêter">${ICON.close}</button><div class="mtime"></div><div class="mscore"></div></div><div class="msub"></div><div class="mbot"><div class="mhint"></div><div class="gauge"><i></i></div></div></div>`);
    this.sheet = $('<div class="sheetwrap hidden"><div class="scrim"></div><section class="sheet" role="dialog"><header><h2></h2><button class="x" aria-label="Fermer">' + ICON.close + '</button></header><div class="tabs"></div><div class="body"></div></section></div>');
    for (const el of [this.fxl, this.bubble, this.dreamEl, this.combo_, this.topEl, this.lane, this.hintEl, this.bar, this.places, this.dock, this.mhud, this.center, this.fadeEl, this.sheet]) root.appendChild(el);
    this.topEl.querySelector('.dayp').onclick = () => this.open('journal'); this.topEl.querySelector('.lvl').onclick = () => this.open('journal'); this.topEl.querySelector('.pts').onclick = () => this.open('shop');
    this.topEl.querySelector('.ffb').onclick = () => G.days.toggleFast();
    this.dock.querySelector('[data-k="places"]').onclick = () => this.togglePlaces(); this.dock.querySelector('[data-k="acts"]').onclick = () => this.open('acts'); this.dock.querySelector('[data-k="inv"]').onclick = () => this.open('inv'); this.dock.querySelector('[data-k="shop"]').onclick = () => this.open('shop');
    this.places.querySelectorAll('[data-room]').forEach((b) => (b.onclick = () => { this.togglePlaces(false); audio.play('tap'); G.enterRoom(b.dataset.room); }));
    this.sheet.querySelector('.scrim').onclick = () => this.closeSheets(); this.sheet.querySelector('.x').onclick = () => this.closeSheets();
    this.mhud.querySelector('.quit').onclick = () => G.mini?.finish({ quit: true });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') this.closeSheets(); });
    addEventListener('pointerdown', (e) => { this.pdown = true; if (!this.places.classList.contains('hidden') && !this.places.contains(e.target) && !e.target.closest?.('[data-k="places"]')) this.togglePlaces(false); }, true); addEventListener('pointerup', () => (this.pdown = false), true); addEventListener('pointercancel', () => (this.pdown = false), true);
    this.refresh(); this.layout(); addEventListener('resize', () => this.layout()); setInterval(() => this.clock(), 500);
  }
  blocking() { return !this.sheet.classList.contains('hidden') || !!this.center.querySelector('.card'); }
  layout() { // Pendant un mini-jeu le dock est masqué : on garde le cadrage de la salle (sinon la caméra part très loin, ex. barre Safari qui se replie).
    if (document.body.classList.contains('inmini')) return; const top = this.topEl.getBoundingClientRect().bottom + 4; const r = (this.bar.childElementCount ? this.bar : this.dock).getBoundingClientRect(); if (!r.height) return; const bot = innerHeight - r.top + 6; this.G.engine.setInsets(top, bot); }
  refresh() {
    const G = this.G, s = G.s; this.points(s.pts); this.clock(); this.level();
    const id = G.room?.id; this.dock.querySelector('[data-k="places"] .ic').innerHTML = ICON[roomById(id || 'chambre').icon]; this.dock.querySelector('[data-k="places"] .lb').textContent = roomById(id || 'chambre').name; this.dock.querySelector('[data-k="places"]').style.setProperty('--c', RCOL[id || 'chambre']);
    this.places.querySelectorAll('[data-room]').forEach((b) => { const n = SHOP.filter((i) => i.room === b.dataset.room && G.has(i.id)).length; b.classList.toggle('cur', id === b.dataset.room); b.querySelector('.n').textContent = b.dataset.room === 'chambre' ? '' : n ? String(n) : 'vide'; b.classList.toggle('empty', !n && b.dataset.room !== 'chambre'); });
    if (!G.mini) { const aff = G.affordable().length; this.dot('shop', (s.hints.shop && !s.disc.shopSeen) || (!!s.disc.shopSeen && aff > (this.lastAff ?? aff))); this.dot('inv', Object.keys(UPGRADES).some((k) => { const lv = G.lv(k); const u = UPGRADES[k][lv - 1]; return lv && u && s.pts >= u.price; })); }
    this.renderBar();
  }
  setRoom() { this.refresh(); }
  togglePlaces(on) { const el = this.places; const show = on ?? el.classList.contains('hidden'); el.classList.toggle('hidden', !show); document.body.classList.toggle('placeson', show); if (show) { audio.play('open'); this.refresh(); } }
  /** Barre d'actions de la pièce : jeux de la salle de sport, outils de l'atelier. */
  renderBar() {
    const G = this.G, id = G.room?.id; let html = '';
    if (id === 'sport') html = Object.entries(GAMES).filter(([, g]) => G.has(g.need)).map(([k, g]) => `<button data-play="${k}"><span>${ICON[g.icon]}</span>${g.name}</button>`).join('');
    if (id === 'atelier' && G.has('mannequin')) { html = `<button data-tool="main" class="${G.tool === 'main' ? 'on' : ''}"><span>${ICON.hand}</span>Main</button>${G.has('marteau') ? `<button data-tool="marteau" class="${G.tool === 'marteau' ? 'on' : ''}"><span>${ICON.hammer}</span>Marteau</button>` : ''}<button data-act="dummy"><span>${ICON.dummy}</span>${G.rooms.atelier.intact() ? 'Remettre' : 'Neuf'}${G.rooms.atelier.intact() ? '' : `<small>${ICON.coin}30</small>`}</button>`; }
    if (this.barHtml === html) return; this.barHtml = html; this.bar.innerHTML = html; this.bar.classList.toggle('hidden', !html);
    this.bar.querySelectorAll('[data-play]').forEach((b) => (b.onclick = () => G.startMini(b.dataset.play)));
    this.bar.querySelectorAll('[data-tool]').forEach((b) => (b.onclick = () => G.setTool(b.dataset.tool)));
    this.bar.querySelector('[data-act="dummy"]')?.addEventListener('click', () => { G.newDummy(); this.barHtml = null; this.refresh(); });
    requestAnimationFrame(() => this.layout());
  }
  clock() { const G = this.G; if (!G?.s) return; const f = G.s.f; const n = isNight(f) || hourOf(f) < 6; const el = this.topEl; el.querySelector('.ci').innerHTML = n ? ICON.moon : ICON.sun; el.querySelector('.dayp').classList.toggle('night', n); el.querySelector('.dn').textContent = G.s.day > 15 ? `Jour ${G.s.day} ∞` : `Jour ${G.s.day}`;
    el.querySelector('.dayp .arc .fg').style.strokeDashoffset = String(106.8 * (1 - f)); const ff = el.querySelector('.ffb'); ff.innerHTML = n ? ICON.zz : ICON.ff; ff.classList.toggle('on', G.days.speed > 1); ff.setAttribute('aria-label', n ? 'Dormir jusqu\'au matin' : 'Accélérer le temps'); }
  level() { const s = this.G?.s; if (!s) return; const el = this.topEl.querySelector('.lvl'); el.querySelector('.lv').textContent = String(levelOf(s.earned)); el.querySelector('.arc .fg').style.strokeDashoffset = String(106.8 * (1 - levelProg(s.earned))); }
  points(v, bump) { const el = this.topEl.querySelector('.pts'); el.querySelector('.pv').textContent = fmt(v); if (bump) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } }
  dot(k, on) { this.dock.querySelector(`[data-k="${k}"]`)?.classList.toggle('on', !!on); }

  // ---------- Retours visuels (sobres) ----------
  word(text, p, k = 0.5, color = '#ff6fae') { if (!p || p.z > 1 || this.fxl.querySelectorAll('.word').length) return; const el = $(`<b class="word">${esc(text)}</b>`); el.style.left = `${clamp(p.x, 60, innerWidth - 60)}px`; el.style.top = `${clamp(p.y, 110, innerHeight - 160)}px`; el.style.setProperty('--c', color); el.style.setProperty('--s', String(0.75 + k * 0.5)); el.style.setProperty('--r', `${rand(-8, 8)}deg`); this.fxl.appendChild(el); setTimeout(() => el.remove(), 850); }
  pop(text, p, label) {
    if (!p || p.z > 1) return; const now = performance.now(); const n = +String(text).replace(/[^0-9]/g, ''); const lp = this.lastPop; const isNum = /^\+/.test(String(text));
    if (isNum && lp && now - lp.t < 700 && lp.el.isConnected) { lp.n += n; lp.t = now; lp.el.querySelector('b').textContent = `+${fmt(lp.n)}`; if (label) { lp.el.querySelector('i')?.remove(); lp.el.insertAdjacentHTML('beforeend', `<i>${esc(label)}</i>`); } lp.el.style.animation = 'none'; void lp.el.offsetWidth; lp.el.style.animation = ''; return; }
    if (this.fxl.querySelectorAll('.popn').length >= 2) this.fxl.querySelector('.popn')?.remove();
    const el = $(`<div class="popn"><b>${esc(text)}</b>${label ? `<i>${esc(label)}</i>` : ''}</div>`); el.style.left = `${clamp(p.x, 70, innerWidth - 70)}px`; el.style.top = `${clamp(p.y, 120, innerHeight - 170)}px`; this.fxl.appendChild(el); setTimeout(() => el.remove(), 1300); if (isNum) this.lastPop = { el, t: now, n };
  }
  combo(n, mult) { const el = this.combo_; el.querySelector('b').textContent = `COMBO ×${n}`; el.querySelector('i').textContent = `×${String(Math.round(mult * 10) / 10).replace('.', ',')}`; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); clearTimeout(this.comboT); this.comboT = setTimeout(() => el.classList.remove('show'), 1400); }
  say(text, sec = 2) { const b = this.bubble; if (!text) { b.classList.remove('show'); return; } if (this.dreamEl.classList.contains('show')) return; b.querySelector('span').textContent = text; b.classList.add('show'); clearTimeout(this.sayT); this.sayT = setTimeout(() => b.classList.remove('show'), sec * 1000); }
  dream(icons, dark) { const d = this.dreamEl; if (!icons) { d.classList.remove('show'); return; } this.bubble.classList.remove('show'); d.innerHTML = `<span class="dc">${icons.map((i) => ICON[i] || '').join('')}</span>`; d.classList.toggle('dark', !!dark); d.classList.add('show'); }
  updateBubble(p) { if (!p) return; const b = this.bubble; const w = b.offsetWidth || 120; b.style.transform = `translate(${clamp(p.x - w / 2, 8, innerWidth - w - 8)}px, ${clamp(p.y - 70, 120, innerHeight - 220)}px)`; this.dreamEl.style.transform = `translate(${clamp(p.x - 20, 8, innerWidth - 150)}px, ${clamp(p.y - 120, 120, innerHeight - 240)}px)`; }
  zzz(p) { if (!p || p.z > 1) return; const el = $(`<b class="zz">z</b>`); el.style.left = `${clamp(p.x + 20, 20, innerWidth - 20)}px`; el.style.top = `${clamp(p.y - 30, 100, innerHeight - 120)}px`; this.fxl.appendChild(el); setTimeout(() => el.remove(), 2200); }
  fade(on) { this.fadeEl.classList.toggle('show', on); }
  toast(text, icon = 'sparkle', cls = '') { this.q.push({ text, icon, cls }); if (this.q.length > 4) this.q.splice(1, 1); if (!this.toastOn) this.nextToast(); }
  nextToast() { const m = this.q.shift(); if (!m) { this.toastOn = false; return; } this.toastOn = true; const el = $(`<div class="toast ${m.cls}"><span class="ti">${ICON[m.icon] || ICON.sparkle}</span><span>${m.text}</span></div>`); this.lane.appendChild(el); setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); this.nextToast(); }, 300); }, this.q.length ? 1700 : 2500); }
  discovery(name, pts) { this.toast(`<small>Découverte</small> ${esc(name)} <b>+${pts}</b>`, 'sparkle', 'disc'); this.hint(null); }
  hint(text, icon = 'hand') { const h = this.hintEl; if (!text) { h.classList.remove('show'); return; } h.innerHTML = `<span class="hi">${ICON[icon] || ''}</span>${esc(text)}`; h.classList.add('show'); }
  banner(title, sub, cls = '') { this.centerMsg(`<div class="banner ${cls}"><b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div>`, 2400); }
  centerMsg(html, ms) { this.cq.push({ html, ms }); if (!this.cOn) this.nextCenter(); }
  nextCenter() { const m = this.cq.shift(); if (!m) { this.cOn = false; return; } this.cOn = true; const el = $(m.html); this.center.appendChild(el); setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); this.nextCenter(); }, 400); }, m.ms); }
  countdown() { const el = $('<div class="count">Prêt ?</div>'); this.center.appendChild(el); setTimeout(() => { el.textContent = 'GO !'; el.classList.add('go'); audio.play('perfect'); }, 650); setTimeout(() => el.remove(), 1300); }
  away(r) {
    const el = $(`<div class="away"><b>Pendant ton absence · ${esc(r.time)}</b>${r.pts ? `<span>${ICON.coin}+${fmt(r.pts)} pièces produites par l'usine</span>` : ''}${r.events.map((e) => `<i>${esc(e)}</i>`).join('')}${r.capped ? '<small>Production plafonnée à 8 h.</small>' : ''}</div>`);
    this.root.appendChild(el); const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }; el.onclick = close; setTimeout(close, 7500);
  }

  // ---------- Mini-jeux ----------
  enterMini(id) { document.body.classList.add('inmini'); this.togglePlaces(false); this.mhud.classList.remove('hidden'); this.mhud.dataset.g = id; this.hint(null); this.say(null); this.dream(null); }
  exitMini() { document.body.classList.remove('inmini'); this.mhud.classList.add('hidden'); this.center.querySelectorAll('.card,.count').forEach((e) => e.remove()); this.barHtml = null; this.refresh(); this.layout(); }
  hud(o) {
    const m = this.mhud; const t = m.querySelector('.mtime'); t.textContent = o.time != null ? `${Math.ceil(o.time)} s` : o.label || ''; t.classList.toggle('low', o.time != null && o.time < 5);
    m.querySelector('.mscore').textContent = fmt(o.score); m.querySelector('.msub').textContent = o.dist || o.streak || ''; m.querySelector('.mhint').textContent = o.hint || '';
    const g = m.querySelector('.gauge'); g.classList.toggle('hidden', o.gauge == null); if (o.gauge != null) { g.firstChild.style.width = `${Math.round(o.gauge * 100)}%`; g.classList.toggle('full', o.gauge >= 1); }
  }
  /** Résultats : en haut (hors zone de jeu), boutons inactifs 1,5 s puis jusqu'à ce que le doigt soit relevé. */
  endCard(r, again, back) {
    const g = GAMES[r.id]; const pl = (n, w) => `${n || 0} ${w}${n > 1 ? 's' : ''}`;
    const extra = { boxe: `Combo ×${r.combo || 0} · ${pl(r.counters, 'contre')} · ${pl(r.supers, 'super coup')}`, baseball: `Plus long coup : ${r.best || 0} m`, basket: `${pl(r.baskets, 'panier')} · série ×${r.streak || 0}`, bowling: `${pl(r.pins, 'quille')} · ${pl(r.strikes, 'strike')} · ${pl(r.spares, 'spare')}`, foot: `${pl(r.goals, 'but')} sur ${g.shots}` }[r.id] || '';
    const wrap = $(`<div class="card endwrap"><div class="block"></div><div class="end"><div class="eic">${ICON[g.icon]}</div><h3>${esc(g.name)}</h3><div class="big">${fmt(r.score)}</div>${r.rec ? '<div class="rec">Nouveau record !</div>' : `<div class="old">Record : ${fmt(r.old)}</div>`}<p>${esc(extra)}</p><div class="gain">${ICON.coin}+${fmt(r.pts)} pièces</div>
      <div class="row"><button class="btn ghost" data-a="back" disabled>Retour</button><button class="btn" data-a="again" disabled>Rejouer</button></div><div class="wait"><i></i></div></div></div>`);
    this.center.appendChild(wrap); const btns = wrap.querySelectorAll('button'); const t0 = performance.now();
    const tick = () => { if (!wrap.isConnected) return; if (performance.now() - t0 >= 1500 && !this.pdown) { btns.forEach((b) => { b.disabled = false; }); wrap.classList.add('ready'); } else setTimeout(tick, 80); }; setTimeout(tick, 1500);
    wrap.querySelector('[data-a="again"]').onclick = () => { audio.play('tap'); wrap.remove(); again(); }; wrap.querySelector('[data-a="back"]').onclick = () => { audio.play('tap'); wrap.remove(); back(); };
  }
  warning(go) { const el = $(`<div class="card warn"><div class="eic">${ICON.heart}</div><h3>MIMO</h3><p>Voici Mimo. Joue avec lui, équipe sa maison comme tu veux, découvre chaque équipement à ton rythme.<br><b>Il se souvient de tout</b>, alors sois gentil.</p><button class="btn">Jouer</button></div>`); this.center.appendChild(el); el.querySelector('button').onclick = () => { el.remove(); go(); }; }

  // ---------- Feuilles : boutique, activités, inventaire, journal ----------
  open(k, tab) { if (this.G.mini) return; this.togglePlaces(false); audio.play('open'); this.cur = k; if (tab) this.tab = tab; this.sheet.classList.remove('hidden'); this.sheet.dataset.k = k; if (k === 'shop') { this.dot('shop', false); this.G.s.disc.shopSeen = 1; this.lastAff = this.G.affordable().length; this.hint(null); } this.renderSheet(); }
  closeSheets() { if (this.sheet.classList.contains('hidden')) return; audio.play('close'); this.sheet.classList.add('hidden'); this.cur = null; cancelAnimationFrame(this.pvRaf); this.pvRaf = 0; this.G.save(); this.refresh(); }
  renderSheet() {
    const k = this.cur, G = this.G, s = G.s; const h = this.sheet.querySelector('h2'), tabs = this.sheet.querySelector('.tabs'), body = this.sheet.querySelector('.body'); tabs.innerHTML = ''; tabs.classList.toggle('hidden', k !== 'shop');
    if (k === 'shop') {
      h.innerHTML = `Boutique <span class="hpts">${ICON.coin}${fmt(s.pts)}</span>`; const T = [['tout', 'Tout'], ...ROOMS.map((r) => [r.id, r.name])]; if (!T.some(([id]) => id === this.tab)) this.tab = 'tout';
      tabs.innerHTML = T.map(([id, n]) => `<button data-t="${id}" class="${id === this.tab ? 'on' : ''}">${n}</button>`).join(''); tabs.querySelectorAll('button').forEach((b) => (b.onclick = () => { this.tab = b.dataset.t; audio.play('tap'); this.renderSheet(); }));
      const list = SHOP.filter((i) => this.tab === 'tout' || i.room === this.tab).sort((a, b) => (G.has(a.id) - G.has(b.id)) || a.price - b.price);
      body.innerHTML = `${s.disc.shopSeen && !Object.keys(s.owned).length ? '<p class="note">Choisis librement ton premier équipement. Tout reste visible : économise pour ce qui te fait envie.</p>' : ''}<div class="grid">${list.map((i) => this.itemCard(i)).join('')}</div>`;
      body.querySelectorAll('[data-buy]').forEach((b) => (b.onclick = () => { if (G.buy(b.dataset.buy)) { this.renderSheet(); setTimeout(() => this.closeSheets(), 350); } else { b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 400); } }));
    } else if (k === 'acts') {
      h.textContent = 'Activités'; const asleep = G.days.asleep || hourOf(s.f) >= 22 || hourOf(s.f) < 6;
      body.innerHTML = `${asleep ? `<p class="note">${ICON.moon} Mimo dort. Touche la lune en haut pour passer au matin.</p>` : ''}<div class="acts">${Object.entries(GAMES).map(([id, g]) => { const it = byId(g.need); const own = G.has(g.need); const rec = id === 'baseball' ? (s.rec.bbDist ? `${s.rec.bbDist} m` : '') : s.rec[id] ? fmt(s.rec[id]) : '';
        return `<div class="act ${own ? '' : 'off'}"><canvas class="pv" data-pv="${it.id}"></canvas><div class="at"><b>${esc(g.name)}</b><small>${esc(g.desc)}</small>${rec ? `<small class="rec">Record : ${rec}</small>` : ''}</div>${own ? `<button class="btn sm" data-play="${id}" ${asleep ? 'disabled' : ''}>Jouer</button>` : `<button class="btn sm ghost" data-see="${it.id}">${ICON.coin}${fmt(it.price)}</button>`}</div>`; }).join('')}</div>
        <p class="note">Les jeux d'arcade se jouent dans la salle de sport. L'atelier et l'usine s'ouvrent depuis Lieux.</p>`;
      body.querySelectorAll('[data-play]').forEach((b) => (b.onclick = () => { this.closeSheets(); G.startMini(b.dataset.play); }));
      body.querySelectorAll('[data-see]').forEach((b) => (b.onclick = () => { this.tab = 'sport'; this.cur = 'shop'; this.open('shop', 'sport'); }));
    } else if (k === 'inv') {
      h.innerHTML = `Inventaire <span class="hpts">${ICON.coin}${fmt(s.pts)}</span>`; const own = SHOP.filter((i) => G.has(i.id));
      body.innerHTML = own.length ? ROOMS.map((r) => { const L = own.filter((i) => i.room === r.id); if (!L.length) return ''; return `<h4 class="ih"><span style="--c:${RCOL[r.id]}">${ICON[r.icon]}</span>${r.name}<button class="btn sm ghost" data-go="${r.id}">${G.room.id === r.id ? 'Ici' : 'Y aller'}</button></h4><div class="inv">${L.map((i) => this.invRow(i)).join('')}</div>`; }).join('')
        : `<p class="note">Rien pour l'instant. Tu commences avec ${fmt(100)} pièces : trois équipements sont déjà à ta portée.</p><button class="btn wide" data-shop>Voir la boutique</button>`;
      body.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => { this.closeSheets(); G.enterRoom(b.dataset.go); }));
      body.querySelectorAll('[data-up]').forEach((b) => (b.onclick = () => { if (G.upgrade(b.dataset.up)) this.renderSheet(); else { b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 400); } }));
      body.querySelectorAll('[data-play]').forEach((b) => (b.onclick = () => { this.closeSheets(); G.startMini(b.dataset.play); }));
      body.querySelector('[data-shop]')?.addEventListener('click', () => this.open('shop'));
    } else if (k === 'journal') {
      const m = G.meta.settings; const r = s.rec; const mem = s.mem; const info = dayInfo(s.day); const mood = moodOf(s.trust); const lv = levelOf(s.earned);
      h.textContent = s.day > 15 ? `Jour ${s.day} · mode infini` : `Jour ${s.day} / 15 · ${info.title}`;
      body.innerHTML = `<div class="lvlrow"><b>Niveau ${lv}</b><div class="bar"><i style="width:${Math.round(levelProg(s.earned) * 100)}%"></i></div><small>${fmt(s.earned)} / ${fmt(levelNeed(lv))} pièces gagnées · un cadeau à chaque niveau</small></div>
        <h4>Mimo</h4><div class="prof"><div class="pl"><b>${esc(mood.name)}</b><span>${{ joueur: 'Il vient vers toi, il sautille, il te rapporte la balle.', calme: 'Il flâne, il s\'assoit, il regarde par la fenêtre.', prudent: 'Il garde un peu ses distances. Sois doux avec lui.', craintif: 'Il se cache et baisse les oreilles. Laisse-le dormir, joue doucement.' }[mood.id]}</span></div>
        <div class="mem">${[`${Math.max(1, s.day)} jour${s.day > 1 ? 's' : ''} ensemble`, mem.fetches ? `${mem.fetches} balle${mem.fetches > 1 ? 's' : ''} rapportée${mem.fetches > 1 ? 's' : ''}` : '', mem.throws ? `lancé ${mem.throws} fois` : '', mem.minis ? `${mem.minis} partie${mem.minis > 1 ? 's' : ''} d'arcade` : '', mem.sleeps ? `${mem.sleeps} bonne${mem.sleeps > 1 ? 's' : ''} nuit${mem.sleeps > 1 ? 's' : ''}` : '', mem.deprived ? `${mem.deprived} nuit${mem.deprived > 1 ? 's' : ''} blanche${mem.deprived > 1 ? 's' : ''}` : '', mem.dreams ? `${mem.dreams} rêve${mem.dreams > 1 ? 's' : ''}` : ''].filter(Boolean).map((t) => `<span>${t}</span>`).join('')}</div>
        ${mem.events.slice(-3).reverse().map((e) => `<p class="memo">Jour ${e.d} · ${esc(e.text)}</p>`).join('')}</div>
        <h4>Records</h4><div class="recs">${[['Boxe', r.boxe ? fmt(r.boxe) : '—'], ['Basket', r.basket ? fmt(r.basket) : '—'], ['Baseball', r.bbDist ? `${r.bbDist} m` : '—'], ['Bowling', r.bowling ? fmt(r.bowling) : '—'], ['Football', r.foot ? fmt(r.foot) : '—'], ['Vol', r.air ? `${String(r.air).replace('.', ',')} s` : '—'], ['Atelier', r.force ? `${r.force}` : '—'], ['Usine', s.factory.shipped ? fmt(s.factory.shipped) : '—']].map(([a, b]) => `<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>
        <h4>Réglages</h4><div class="sets"><label>Musique<input type="range" min="0" max="1" step="0.05" value="${m.music}" data-s="music"></label><label>Effets<input type="range" min="0" max="1" step="0.05" value="${m.sfx}" data-s="sfx"></label>
        <label class="ck">Vibrations<input type="checkbox" ${m.haptics ? 'checked' : ''} data-s="haptics"></label><label class="ck">Ralentis et secousses<input type="checkbox" ${m.motion ? 'checked' : ''} data-s="motion"></label></div>
        <button class="btn ghost wide danger" data-reset>Tout recommencer</button>`;
      body.querySelectorAll('[data-s]').forEach((i) => (i.oninput = () => { const k2 = i.dataset.s; m[k2] = i.type === 'checkbox' ? i.checked : +i.value; audio.setVolumes(m.music, m.sfx); setHaptics(m.haptics); G.engine.motion = m.motion; G.saveMeta?.(); }));
      const rb = body.querySelector('[data-reset]'); rb.onclick = () => { if (rb.dataset.sure) G.reset(); else { rb.dataset.sure = 1; rb.textContent = 'Sûr ? Tout sera effacé. Touche encore.'; } };
    }
    body.scrollTop = 0; this.startPreviews();
  }
  itemCard(i) {
    const G = this.G, s = G.s; const owned = G.has(i.id); const poor = s.pts < i.price; const k = Math.min(1, s.pts / i.price);
    const btn = owned ? '<span class="own">Installé</span>' : poor ? `<div class="save"><div class="bar"><i style="width:${Math.round(k * 100)}%"></i></div><small>${ICON.coin}${fmt(i.price)} · encore ${fmt(i.price - s.pts)}</small></div>` : `<button class="btn sm buy" data-buy="${i.id}">${ICON.coin}${fmt(i.price)}</button>`;
    return `<div class="item ${owned ? 'owned' : ''} ${poor && !owned ? 'poor' : ''}"><canvas class="pv" data-pv="${i.id}"></canvas><span class="room" style="--c:${RCOL[i.room]}">${ICON[roomById(i.room).icon]}${roomById(i.room).name}</span><b>${esc(i.name)}</b><p>${esc(i.desc)}</p>${btn}</div>`;
  }
  invRow(i) {
    const G = this.G, s = G.s; const lv = G.lv(i.id); const ups = UPGRADES[i.id] || []; const u = ups[lv - 1]; const game = i.game;
    const up = u ? `<button class="btn sm buy ${s.pts < u.price ? 'poor' : ''}" data-up="${i.id}" title="${esc(u.desc)}">${ICON.up}${fmt(u.price)}</button>` : ups.length ? '<span class="own">Max</span>' : '';
    return `<div class="irow"><canvas class="pv sm" data-pv="${i.id}"></canvas><div class="it"><b>${esc(i.name)}</b>${ups.length ? `<small>Niveau ${lv}/${ups.length + 1}${u ? ` · prochain : <em>${esc(u.name)}</em>` : ' · maximum'}</small>` : ''}${u ? `<p>${esc(u.desc)}</p>` : ''}</div><div class="ib">${game ? `<button class="btn sm ghost" data-play="${game}">Jouer</button>` : ''}${up}</div></div>`;
  }
  /** Les aperçus animés tournent seulement pendant que la feuille est ouverte. */
  startPreviews() {
    cancelAnimationFrame(this.pvRaf); const cvs = [...this.sheet.querySelectorAll('canvas[data-pv]')]; if (!cvs.length) return; cvs.forEach(initCanvas);
    const t0 = performance.now(); const loop = (now) => { if (this.sheet.classList.contains('hidden')) return; const t = (now - t0) / 1000; const H = innerHeight; for (const cv of cvs) { const r = cv.getBoundingClientRect(); if (r.bottom < 0 || r.top > H) continue; drawPreview(cv, cv.dataset.pv, t + (cv.dataset.pv.length % 5) * 0.3); } this.pvRaf = requestAnimationFrame(loop); };
    this.pvRaf = requestAnimationFrame(loop);
  }
}
