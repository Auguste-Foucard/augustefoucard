// Interface très minimaliste : jour + soleil/lune et objectifs (haut gauche), points + énergie (haut droite),
// deux boutons en bas (Boutique, Mini-jeux). Tout le reste passe par la scène, la lumière et la créature.
// Un seul message à la fois, une seule bulle, jamais de textes superposés.
import { ICON } from './icons.js';
import { SHOP, CATS, byId, GAMES, STAGES, stageProgress, unlockDay, MACHINES, FEATURES, dayInfo, energyMax, hourOf, isNight } from './data.js';
import { audio } from './audio.js';
import { setHaptics } from './haptics.js';
import { fmt, clamp, rand } from './util.js';

const $ = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ICOL = { jeu: '#ff7aa2', objet: '#7fb8ff', potion: '#b48cff', amelio: '#ffb84d', machine: '#7fd8c3' };

export class UI {
  init(G) {
    this.G = G; const root = document.getElementById('ui'); this.root = root; root.innerHTML = ''; this.q = []; this.cq = []; this.pdown = false;
    this.topEl = $(`<div class="hud"><div class="hl"><button class="dayp" aria-label="Journal"><span class="clock"><svg class="arc" viewBox="0 0 40 40"><circle cx="20" cy="20" r="17"/><circle class="fg" cx="20" cy="20" r="17"/></svg><span class="ci"></span></span><b class="dn">Jour 1</b></button>
      <button class="ffb" aria-label="Accélérer le temps">${ICON.ff}</button></div>
      <div class="hr"><button class="pts" aria-label="Boutique"><span class="star">${ICON.star}</span><b class="pv">0</b></button><div class="nrg" aria-label="Énergie"></div></div></div>`);
    this.objEl = $('<button class="objp" aria-label="Objectifs du jour"></button>');
    this.lane = $('<div class="lane" aria-live="polite"></div>'); this.fxl = $('<div class="fxl"></div>'); this.bubble = $('<div class="bubble"><span></span></div>'); this.dreamEl = $('<div class="dream"></div>');
    this.combo_ = $('<div class="combo"><b></b><i></i></div>'); this.center = $('<div class="center"></div>'); this.hintEl = $('<div class="hint"></div>'); this.fadeEl = $('<div class="fade"><b>Z z z…</b></div>');
    this.dock = $(`<nav class="dock">${[['shop', 'Boutique', 'bag'], ['games', 'Mini-jeux', 'play']].map(([k, l, i]) => `<button data-k="${k}"><span class="ic">${ICON[i]}</span><span class="lb">${l}</span><i class="dot"></i></button>`).join('')}</nav>`);
    this.mhud = $(`<div class="mhud hidden"><div class="mtop"><button class="quit" aria-label="Arrêter">${ICON.close}</button><div class="mtime"></div><div class="mscore"></div></div><div class="msub"></div><div class="mbot"><div class="mhint"></div><div class="gauge"><i></i></div></div></div>`);
    this.sheet = $('<div class="sheetwrap hidden"><div class="scrim"></div><section class="sheet" role="dialog"><header><h2></h2><button class="x" aria-label="Fermer">' + ICON.close + '</button></header><div class="tabs"></div><div class="body"></div></section></div>');
    for (const el of [this.fxl, this.bubble, this.dreamEl, this.combo_, this.topEl, this.objEl, this.lane, this.hintEl, this.dock, this.mhud, this.center, this.fadeEl, this.sheet]) root.appendChild(el);
    this.topEl.querySelector('.dayp').onclick = () => this.open('journal'); this.objEl.onclick = () => this.open('journal'); this.topEl.querySelector('.pts').onclick = () => this.open('shop');
    this.topEl.querySelector('.ffb').onclick = () => G.days.toggleFast();
    this.dock.querySelectorAll('button').forEach((b) => (b.onclick = () => this.open(b.dataset.k)));
    this.sheet.querySelector('.scrim').onclick = () => this.closeSheets(); this.sheet.querySelector('.x').onclick = () => this.closeSheets();
    this.mhud.querySelector('.quit').onclick = () => G.mini?.finish({ quit: true });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') this.closeSheets(); });
    addEventListener('pointerdown', () => (this.pdown = true), true); addEventListener('pointerup', () => (this.pdown = false), true); addEventListener('pointercancel', () => (this.pdown = false), true);
    this.refresh(); this.layout(); addEventListener('resize', () => this.layout()); setInterval(() => this.clock(), 500);
  }
  blocking() { return !this.sheet.classList.contains('hidden') || !!this.center.querySelector('.card'); }
  layout() { const top = this.topEl.getBoundingClientRect().bottom + 4; const bot = innerHeight - this.dock.getBoundingClientRect().top + 6; this.G.engine.setInsets(top, bot); }
  refresh() {
    const G = this.G, s = G.s; this.points(s.pts); this.clock(); const max = energyMax(s.day); this.topEl.querySelector('.nrg').innerHTML = `${ICON.energy}${Array.from({ length: max }, (_, i) => `<i class="${i < s.energy ? 'on' : ''}"></i>`).join('')}`;
    const done = s.obj.list.filter((o) => o.done).length; this.objEl.innerHTML = `${ICON.check}<b>${done}/${s.obj.list.length}</b>`; this.objEl.classList.toggle('all', done === s.obj.list.length && done > 0);
    if (!this.G.mini) this.dot('shop', G.affordable().length > (this.lastAff ?? 0) || !s.disc.shopSeen);
  }
  /** Soleil ou lune, et un arc qui avance avec l'heure. Le bouton devient « dormir » la nuit. */
  clock() { const G = this.G; if (!G?.s) return; const f = G.s.f; const n = isNight(f) || hourOf(f) < 6; const el = this.topEl; el.querySelector('.ci').innerHTML = n ? ICON.moon : ICON.sun; el.querySelector('.dayp').classList.toggle('night', n); el.querySelector('.dn').textContent = G.s.day > 15 ? `Jour ${G.s.day} ∞` : `Jour ${G.s.day}`;
    el.querySelector('.arc .fg').style.strokeDashoffset = String(106.8 * (1 - f)); const ff = el.querySelector('.ffb'); ff.innerHTML = n ? ICON.zz : ICON.ff; ff.classList.toggle('on', G.days.speed > 1); ff.setAttribute('aria-label', n ? 'Dormir jusqu\'au matin' : 'Accélérer le temps'); }
  points(v, bump) { const el = this.topEl.querySelector('.pts'); el.querySelector('.pv').textContent = fmt(v); if (bump) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } }
  energyShake() { const e = this.topEl.querySelector('.nrg'); e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); }
  level() {} stageBar() {}
  dot(k, on) { this.dock.querySelector(`[data-k="${k}"]`)?.classList.toggle('on', !!on); }

  // ---------- Retours visuels (sobres) ----------
  word(text, p, k = 0.5, color = '#ff6fae') { if (!p || p.z > 1 || this.fxl.querySelectorAll('.word').length) return; const el = $(`<b class="word">${esc(text)}</b>`); el.style.left = `${clamp(p.x, 60, innerWidth - 60)}px`; el.style.top = `${clamp(p.y, 110, innerHeight - 140)}px`; el.style.setProperty('--c', color); el.style.setProperty('--s', String(0.75 + k * 0.6)); el.style.setProperty('--r', `${rand(-10, 10)}deg`); this.fxl.appendChild(el); setTimeout(() => el.remove(), 850); }
  pop(text, p, label) {
    if (!p || p.z > 1) return; const now = performance.now(); const n = +String(text).replace(/[^0-9]/g, ''); const lp = this.lastPop;
    if (lp && now - lp.t < 700 && lp.el.isConnected) { lp.n += n; lp.t = now; lp.el.querySelector('b').textContent = `+${fmt(lp.n)}`; if (label) { lp.el.querySelector('i')?.remove(); lp.el.insertAdjacentHTML('beforeend', `<i>${esc(label)}</i>`); } lp.el.style.animation = 'none'; void lp.el.offsetWidth; lp.el.style.animation = ''; return; }
    if (this.fxl.querySelectorAll('.popn').length >= 2) this.fxl.querySelector('.popn')?.remove();
    const el = $(`<div class="popn"><b>${esc(text)}</b>${label ? `<i>${esc(label)}</i>` : ''}</div>`); el.style.left = `${clamp(p.x, 70, innerWidth - 70)}px`; el.style.top = `${clamp(p.y, 120, innerHeight - 150)}px`; this.fxl.appendChild(el); setTimeout(() => el.remove(), 1300); this.lastPop = { el, t: now, n };
  }
  combo(n, mult) { const el = this.combo_; el.querySelector('b').textContent = `COMBO ×${n}`; el.querySelector('i').textContent = `points ×${String(Math.round(mult * 10) / 10).replace('.', ',')}`; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); clearTimeout(this.comboT); this.comboT = setTimeout(() => el.classList.remove('show'), 1400); }
  /** Une seule bulle à la fois. */
  say(text, sec = 2) { const b = this.bubble; if (!text) { b.classList.remove('show'); return; } if (this.dreamEl.classList.contains('show')) return; b.querySelector('span').textContent = text; b.classList.add('show'); clearTimeout(this.sayT); this.sayT = setTimeout(() => b.classList.remove('show'), sec * 1000); }
  dream(icons, dark) { const d = this.dreamEl; if (!icons) { d.classList.remove('show'); return; } this.bubble.classList.remove('show'); d.innerHTML = `<span class="dc">${icons.map((i) => ICON[i] || '').join('')}</span>`; d.classList.toggle('dark', !!dark); d.classList.add('show'); }
  updateBubble(p) { if (!p) return; const b = this.bubble; const w = b.offsetWidth || 120; const x = clamp(p.x - w / 2, 8, innerWidth - w - 8), y = clamp(p.y - 70, 120, innerHeight - 200); b.style.transform = `translate(${x}px, ${y}px)`; this.dreamEl.style.transform = `translate(${clamp(p.x - 20, 8, innerWidth - 150)}px, ${clamp(p.y - 120, 120, innerHeight - 220)}px)`; }
  zzz(p) { if (!p || p.z > 1) return; const el = $(`<b class="zz">z</b>`); el.style.left = `${clamp(p.x + 20, 20, innerWidth - 20)}px`; el.style.top = `${clamp(p.y - 30, 100, innerHeight - 100)}px`; this.fxl.appendChild(el); setTimeout(() => el.remove(), 2200); }
  fade(on) { this.fadeEl.classList.toggle('show', on); }
  /** File de messages : un seul visible, 2,2 s chacun. */
  toast(text, icon = 'sparkle', cls = '') { this.q.push({ text, icon, cls }); if (this.q.length > 4) this.q.splice(1, 1); if (!this.toastOn) this.nextToast(); }
  nextToast() {
    const m = this.q.shift(); if (!m) { this.toastOn = false; return; } this.toastOn = true; const el = $(`<div class="toast ${m.cls}"><span class="ti">${ICON[m.icon] || ICON.sparkle}</span><span>${m.text}</span></div>`); this.lane.appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); this.nextToast(); }, 300); }, this.q.length ? 1700 : 2400);
  }
  discovery(name, pts) { this.toast(`<small>Découverte</small> ${esc(name)} <b>+${pts}</b>`, 'sparkle', 'disc'); if (this.hintKey !== 'potion' || name === 'Première potion') this.hint(null); }
  hint(text, icon = 'hand') { const h = this.hintEl; if (!text) { h.classList.remove('show'); this.hintKey = null; return; } this.hintKey = icon; h.innerHTML = `<span class="hi">${ICON[icon] || ''}</span>${esc(text)}`; h.classList.add('show'); }
  /** Bannières centrales : en file elles aussi. */
  banner(title, sub, cls = '') { this.centerMsg(`<div class="banner ${cls}"><b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div>`, 2300); }
  stageBanner(st, line) { this.centerMsg(`<div class="banner stage st${st.n}"><small>Stade ${st.n} / 6</small><b>${esc(st.name)}</b><span>${esc(line || st.desc)}</span></div>`, 3400); }
  centerMsg(html, ms) { this.cq.push({ html, ms }); if (!this.cOn) this.nextCenter(); }
  nextCenter() { const m = this.cq.shift(); if (!m) { this.cOn = false; return; } this.cOn = true; const el = $(m.html); this.center.appendChild(el); setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); this.nextCenter(); }, 400); }, m.ms); }
  countdown() { const el = $('<div class="count">Prêt ?</div>'); this.center.appendChild(el); setTimeout(() => { el.textContent = 'GO !'; el.classList.add('go'); audio.play('perfect'); }, 650); setTimeout(() => el.remove(), 1300); }
  /** Bilan d'absence, discret, en haut. */
  away(r) {
    const el = $(`<div class="away"><b>Pendant ton absence · ${esc(r.time)}</b>${r.pts ? `<span>${ICON.star}+${fmt(r.pts)} points produits</span>` : ''}${r.orbs ? `<span>${ICON.orb}${r.orbs} anomalie${r.orbs > 1 ? 's' : ''} t'attend${r.orbs > 1 ? 'ent' : ''}</span>` : ''}${r.frags ? `<span>${ICON.crystal}${r.frags} éclat${r.frags > 1 ? 's' : ''} magique${r.frags > 1 ? 's' : ''}</span>` : ''}${r.events.map((e) => `<i>${esc(e)}</i>`).join('')}${r.capped ? '<small>Production plafonnée à 8 h.</small>' : ''}</div>`);
    this.root.appendChild(el); const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }; el.onclick = close; setTimeout(close, 7500);
  }

  // ---------- Mini-jeux ----------
  enterMini(id) { document.body.classList.add('inmini'); this.mhud.classList.remove('hidden'); this.mhud.dataset.g = id; this.hint(null); this.say(null); this.dream(null); }
  exitMini() { document.body.classList.remove('inmini'); this.mhud.classList.add('hidden'); this.center.querySelectorAll('.card,.count').forEach((e) => e.remove()); this.refresh(); this.layout(); }
  hud(o) {
    const m = this.mhud; const t = m.querySelector('.mtime'); t.textContent = o.time != null ? `${Math.ceil(o.time)} s` : o.label || ''; t.classList.toggle('low', o.time != null && o.time < 5);
    m.querySelector('.mscore').textContent = fmt(o.score); m.querySelector('.msub').textContent = o.dist || o.streak || ''; m.querySelector('.mhint').textContent = o.hint || '';
    const g = m.querySelector('.gauge'); g.classList.toggle('hidden', o.gauge == null); if (o.gauge != null) { g.firstChild.style.width = `${Math.round(o.gauge * 100)}%`; g.classList.toggle('full', o.gauge >= 1); }
  }
  /** Résultats : en haut de l'écran (hors de la zone de frappe), boutons inactifs 1,5 s puis jusqu'à ce que le doigt soit relevé. */
  endCard(r, again, back) {
    const g = GAMES[r.id]; const extra = r.id === 'boxe' ? `Meilleur combo ×${r.combo || 0} · ${r.supers || 0} super coup${r.supers > 1 ? 's' : ''}` : r.id === 'baseball' ? `Plus long coup : ${r.best || 0} m` : `${r.baskets || 0} panier${r.baskets > 1 ? 's' : ''} · série ×${r.streak || 0}`;
    const wrap = $(`<div class="card endwrap"><div class="block"></div><div class="end"><div class="eic">${ICON[g.icon]}</div><h3>${esc(g.name)}</h3><div class="big">${fmt(r.score)}</div>${r.rec ? '<div class="rec">Nouveau record !</div>' : `<div class="old">Record : ${fmt(r.old)}</div>`}<p>${esc(extra)}</p><div class="gain">${ICON.star}+${fmt(r.pts)} points</div>
      <div class="row"><button class="btn ghost" data-a="back" disabled>Retour</button><button class="btn" data-a="again" disabled ${r.energy < 1 ? 'data-noen="1"' : ''}>Rejouer ${ICON.energy}1</button></div><div class="wait"><i></i></div></div></div>`);
    this.center.appendChild(wrap); const btns = wrap.querySelectorAll('button'); const t0 = performance.now();
    const tick = () => { if (!wrap.isConnected) return; if (performance.now() - t0 >= 1500 && !this.pdown) { btns.forEach((b) => { b.disabled = b.dataset.noen === '1'; }); wrap.classList.add('ready'); } else setTimeout(tick, 80); }; setTimeout(tick, 1500);
    wrap.querySelector('[data-a="again"]').onclick = () => { audio.play('tap'); wrap.remove(); again(); }; wrap.querySelector('[data-a="back"]').onclick = () => { audio.play('tap'); wrap.remove(); back(); };
    wrap.querySelector('.block').addEventListener('pointerdown', (e) => e.stopPropagation());
  }
  warning(go) { const el = $(`<div class="card warn"><div class="eic">${ICON.warn}</div><h3>LITTLE MONSTER</h3><p>Un petit monstre tout mignon, une chambre, tes doigts, et des journées qui passent.<br>Plus tu joues avec lui, plus il se transforme. <b>Horreur stylisée</b> : déconseillé aux plus jeunes.</p><button class="btn">Jouer</button></div>`); this.center.appendChild(el); el.querySelector('button').onclick = () => { el.remove(); go(); }; }

  // ---------- Feuilles : boutique (et tes affaires), mini-jeux, journal ----------
  open(k, tab) { if (this.G.mini) return; audio.play('open'); this.cur = k; this.tab = tab || this.tab || 'objet'; this.sheet.classList.remove('hidden'); this.sheet.dataset.k = k; this.dot(k, false); if (k === 'shop') { this.G.s.disc.shopSeen = 1; this.lastAff = this.G.affordable().length; } this.renderSheet(); }
  closeSheets() { if (this.sheet.classList.contains('hidden')) return; audio.play('close'); this.sheet.classList.add('hidden'); this.cur = null; this.G.save(); this.refresh(); }
  lockTag(id) { return `<span class="lock">${ICON.lock}Jour ${unlockDay(id)}</span>`; }
  renderSheet() {
    const k = this.cur, G = this.G, s = G.s; const h = this.sheet.querySelector('h2'), tabs = this.sheet.querySelector('.tabs'), body = this.sheet.querySelector('.body'); tabs.innerHTML = ''; tabs.classList.toggle('hidden', k !== 'shop');
    if (k === 'shop') {
      h.innerHTML = `Boutique <span class="hpts">${ICON.star}${fmt(s.pts)}</span>`; tabs.innerHTML = CATS.map((c) => `<button data-t="${c.id}" class="${c.id === this.tab ? 'on' : ''}">${c.name}</button>`).join(''); tabs.querySelectorAll('button').forEach((b) => (b.onclick = () => { this.tab = b.dataset.t; audio.play('tap'); this.renderSheet(); }));
      if (this.tab === 'mine') this.renderMine(body); else body.innerHTML = `<div class="grid">${SHOP.filter((i) => i.cat === this.tab).map((i) => this.itemCard(i)).join('')}</div>`;
      body.querySelectorAll('[data-buy]').forEach((b) => (b.onclick = () => { const id = b.dataset.buy; if (G.buy(id)) { const it = byId(id); this.renderSheet(); if (it.cat === 'objet' || it.cat === 'machine') setTimeout(() => this.closeSheets(), 250); } else { b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 400); } }));
    } else if (k === 'games') {
      h.innerHTML = `Mini-jeux <span class="hpts en">${ICON.energy}${s.energy}</span>`;
      body.innerHTML = `<p class="note">Chaque partie coûte ${ICON.energy}1. L'énergie revient chaque matin.</p><div class="glist">${Object.keys(GAMES).map((id) => { const it = byId(id), g = GAMES[id]; const own = G.has(id); const rec = s.rec[id] || 0; const lock = !G.unlocked(id);
        return `<div class="gcard ${own ? '' : 'locked'}"><div class="gi" style="--c:${ICOL.jeu}">${ICON[g.icon]}</div><div class="gt"><b>${g.name}</b><span>${esc(it.desc)}</span>${own ? `<small>Record : ${fmt(rec)}${id === 'baseball' && s.rec.bbDist ? ` · ${s.rec.bbDist} m` : ''}</small>` : ''}</div>${own ? `<button class="btn" data-play="${id}" ${s.energy < 1 ? 'disabled' : ''}>Jouer</button>` : lock ? this.lockTag(id) : `<button class="btn buy" data-buy="${id}">${ICON.star}${fmt(it.price)}</button>`}</div>`; }).join('')}
        ${['Flipper', 'Chambre du chaos'].map((n) => `<div class="gcard soon"><div class="gi" style="--c:#c9a8ff">${ICON.lock}</div><div class="gt"><b>${n}</b><span>Bientôt.</span></div></div>`).join('')}</div>`;
      body.querySelectorAll('[data-buy]').forEach((b) => (b.onclick = () => { if (G.buy(b.dataset.buy)) this.renderSheet(); }));
    } else if (k === 'journal') {
      const st = STAGES[G.stage - 1]; const m = G.meta.settings; const r = s.rec; const mem = s.mem; const info = dayInfo(s.day); const days = Math.max(1, s.day);
      h.textContent = s.day > 15 ? `Jour ${s.day} · mode infini` : `Jour ${s.day} / 15 · ${info.title}`;
      body.innerHTML = `<h4>Objectifs du jour</h4><div class="objs">${s.obj.list.map((o) => `<div class="obj ${o.done ? 'done' : ''}">${o.done ? ICON.check : '<i></i>'}<span>${esc(G.days.objText(o))}</span></div>`).join('') || '<p class="note">Demain matin.</p>'}</div>
        <p class="note">${ICON.energy} ${s.energy} énergie · les potions, les machines et les mini-jeux en coûtent une. Le reste est libre.</p>
        <h4>Lui</h4><div class="prof"><div class="pl st"><b>${esc(st.name)}</b><span>${esc(st.desc)}</span>${st.n < 6 ? `<div class="bar pink"><i style="width:${Math.round(stageProgress(s.trauma) * 100)}%"></i></div>` : ''}</div>
        <div class="mem">${[`${days} jour${days > 1 ? 's' : ''} ensemble`, mem.throws ? `lancé ${mem.throws} fois` : '', mem.sleeps ? `${mem.sleeps} bonne${mem.sleeps > 1 ? 's' : ''} nuit${mem.sleeps > 1 ? 's' : ''}` : '', mem.deprived ? `${mem.deprived} nuit${mem.deprived > 1 ? 's' : ''} blanche${mem.deprived > 1 ? 's' : ''}` : '', mem.dreams ? `${mem.dreams} rêve${mem.dreams > 1 ? 's' : ''} regardé${mem.dreams > 1 ? 's' : ''}` : '', s.features.length ? `${s.features.length} transformation${s.features.length > 1 ? 's' : ''} fantastique${s.features.length > 1 ? 's' : ''}` : ''].filter(Boolean).map((t) => `<span>${t}</span>`).join('')}</div>
        ${mem.events.slice(-3).reverse().map((e) => `<p class="memo">Jour ${e.d} · ${esc(e.text)}</p>`).join('')}</div>
        <h4>Records</h4><div class="recs">${[['Choc', r.impact ? `${r.impact} km/h` : '—'], ['Combo', r.combo ? `×${r.combo}` : '—'], ['Vol', r.air ? `${String(r.air).replace('.', ',')} s` : '—'], ['Boxe', r.boxe ? fmt(r.boxe) : '—'], ['Baseball', r.bbDist ? `${r.bbDist} m` : '—'], ['Basket', r.basket ? fmt(r.basket) : '—']].map(([a, b]) => `<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>
        <h4>Réglages</h4><div class="sets"><label>Musique<input type="range" min="0" max="1" step="0.05" value="${m.music}" data-s="music"></label><label>Effets<input type="range" min="0" max="1" step="0.05" value="${m.sfx}" data-s="sfx"></label>
        <label class="ck">Vibrations<input type="checkbox" ${m.haptics ? 'checked' : ''} data-s="haptics"></label><label class="ck">Ralentis et secousses<input type="checkbox" ${m.motion ? 'checked' : ''} data-s="motion"></label></div>
        <button class="btn ghost wide danger" data-reset>Tout recommencer</button>`;
      body.querySelectorAll('[data-s]').forEach((i) => (i.oninput = () => { const k2 = i.dataset.s; m[k2] = i.type === 'checkbox' ? i.checked : +i.value; audio.setVolumes(m.music, m.sfx); setHaptics(m.haptics); G.engine.motion = m.motion; G.saveMeta?.(); }));
      const rb = body.querySelector('[data-reset]'); rb.onclick = () => { if (rb.dataset.sure) G.reset(); else { rb.dataset.sure = 1; rb.textContent = 'Sûr ? Il sera perdu à jamais. Touche encore.'; } };
    }
    body.querySelectorAll('[data-play]').forEach((b) => (b.onclick = () => { if (G.startMini(b.dataset.play)) this.closeSheets(); }));
    body.scrollTop = 0;
  }
  renderMine(body) {
    const G = this.G, s = G.s; const objs = SHOP.filter((i) => i.cat === 'objet' && s.owned[i.id]); const mach = SHOP.filter((i) => i.cat === 'machine' && s.owned[i.id]); const pots = SHOP.filter((i) => i.cat === 'potion' && s.potions[i.id] > 0); const ups = SHOP.filter((i) => i.cat === 'amelio' && s.owned[i.id]);
    const placed = (id) => !!(G.props.find(id) || G.machines.find(id));
    body.innerHTML = (!objs.length && !mach.length && !pots.length && !ups.length) ? '<p class="empty">Rien pour l\'instant. Gagne des points en jouant avec lui.</p>' :
      `${mach.length ? `<h4>Machines</h4><div class="inv">${mach.map((i) => { const lv = G.machines.lv(i.id); const cost = MACHINES[i.id].up[lv - 1]; const can = cost && (lv < 2 || s.day >= 9 || s.endless);
        return `<div class="irow"><span class="ii" style="--c:${ICOL.machine}">${ICON[i.icon]}</span><b>${i.name} <small>Niv. ${lv} · ${esc(MACHINES[i.id].lv[lv - 1])}</small></b><div class="ibtns"><button class="tog ${placed(i.id) ? 'on' : ''}" data-place="${i.id}">${placed(i.id) ? 'Posée' : 'Rangée'}</button>${cost ? `<button class="btn sm buy" data-up="${i.id}" ${can ? '' : 'disabled'} title="${esc(MACHINES[i.id].lv[lv])}">Niv. ${lv + 1} ${ICON.star}${fmt(cost)}</button>` : ''}</div></div>`; }).join('')}</div>` : ''}
       ${objs.length ? `<h4>Objets <small>ceux qu'on oublie se rangent tout seuls</small></h4><div class="inv">${objs.map((i) => `<div class="irow"><span class="ii" style="--c:${ICOL.objet}">${ICON[i.icon]}</span><b>${i.name}</b><button class="tog ${placed(i.id) ? 'on' : ''}" data-place="${i.id}">${placed(i.id) ? 'Posé' : 'Rangé'}</button></div>`).join('')}</div>` : ''}
       ${pots.length ? `<h4>Potions <small>elle tombe dans la chambre : glisse-la sur lui</small></h4><div class="inv">${pots.map((i) => `<div class="irow"><span class="ii" style="--c:${i.color}">${ICON.potion}</span><b>${i.name} <small>×${s.potions[i.id]}</small></b><button class="btn sm" data-use="${i.id}" ${s.energy < 1 ? 'disabled' : ''}>Utiliser ${ICON.energy}1</button></div>`).join('')}</div>` : ''}
       ${ups.length ? `<h4>Améliorations</h4><div class="inv">${ups.map((i) => `<div class="irow"><span class="ii" style="--c:${ICOL.amelio}">${ICON[i.icon]}</span><b>${i.name}<small>${esc(i.desc)}</small></b></div>`).join('')}</div>` : ''}
       ${s.features.length ? `<h4>Transformations fantastiques</h4><div class="mem">${s.features.map((f) => `<span>${esc(FEATURES.find((x) => x.id === f)?.name || f)}</span>`).join('')}</div>` : ''}`;
    body.querySelectorAll('[data-place]').forEach((b) => (b.onclick = () => { G.togglePlace(b.dataset.place); this.renderSheet(); }));
    body.querySelectorAll('[data-use]').forEach((b) => (b.onclick = () => { this.closeSheets(); G.usePotion(b.dataset.use); }));
    body.querySelectorAll('[data-up]').forEach((b) => (b.onclick = () => { if (G.upgrade(b.dataset.up)) this.renderSheet(); }));
  }
  itemCard(i) {
    const G = this.G, s = G.s; const owned = i.cat !== 'potion' && s.owned[i.id]; const lock = !G.unlocked(i.id); const poor = s.pts < i.price; const col = i.color || ICOL[i.cat];
    const btn = owned ? '<span class="own">Acquis</span>' : lock ? this.lockTag(i.id) : `<button class="btn sm buy ${poor ? 'poor' : ''}" data-buy="${i.id}">${ICON.star}${fmt(i.price)}</button>`;
    return `<div class="item ${lock ? 'locked' : ''} ${owned ? 'owned' : ''}"><span class="ii" style="--c:${col}">${ICON[i.icon]}</span><b>${esc(i.name)}${i.qty ? ` <small>×${i.qty}</small>` : ''}</b><p>${esc(i.desc)}</p>${btn}</div>`;
  }
}
