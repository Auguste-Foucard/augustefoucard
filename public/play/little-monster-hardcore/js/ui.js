// Interface minimale : niveau en haut à gauche, points en haut à droite, la créature au centre,
// trois boutons en bas (Boutique, Mini-jeux, Inventaire). Le reste n'apparaît que lorsqu'il sert.
import { ICON } from './icons.js';
import { SHOP, CATS, byId, GAMES, STAGES, stageProgress, levelOf, levelProgress, xpFor } from './data.js';
import { audio } from './audio.js';
import { setHaptics } from './haptics.js';
import { fmt, clamp, rand } from './util.js';

const $ = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ICOL = { jeu: '#ff7aa2', objet: '#7fb8ff', potion: '#b48cff', amelio: '#ffb84d' };

export class UI {
  init(G) {
    this.G = G; const root = document.getElementById('ui'); this.root = root; root.innerHTML = '';
    this.topEl = $(`<div class="hud"><button class="lvl" aria-label="Profil et réglages"><svg class="ring" viewBox="0 0 52 52"><circle cx="26" cy="26" r="23"/><circle class="fg" cx="26" cy="26" r="23"/></svg><b class="ln">1</b></button>
      <button class="pts" aria-label="Boutique"><span class="star">${ICON.star}</span><b class="pv">0</b></button></div>`);
    this.lane = $('<div class="lane" aria-live="polite"></div>'); this.fxl = $('<div class="fxl"></div>'); this.bubble = $('<div class="bubble"><span></span></div>');
    this.combo_ = $('<div class="combo"><b></b><i></i></div>'); this.center = $('<div class="center"></div>'); this.hintEl = $('<div class="hint"></div>');
    this.dock = $(`<nav class="dock">${[['shop', 'Boutique', 'bag'], ['games', 'Mini-jeux', 'play'], ['inv', 'Inventaire', 'box']].map(([k, l, i]) => `<button data-k="${k}"><span class="ic">${ICON[i]}</span><span class="lb">${l}</span><i class="dot"></i></button>`).join('')}</nav>`);
    this.mhud = $(`<div class="mhud hidden"><div class="mtop"><button class="quit" aria-label="Arrêter">${ICON.close}</button><div class="mtime"></div><div class="mscore"></div></div><div class="msub"></div><div class="mbot"><div class="mhint"></div><div class="gauge"><i></i></div></div></div>`);
    this.sheet = $('<div class="sheetwrap hidden"><div class="scrim"></div><section class="sheet" role="dialog"><header><h2></h2><button class="x" aria-label="Fermer">' + ICON.close + '</button></header><div class="tabs"></div><div class="body"></div></section></div>');
    for (const el of [this.fxl, this.bubble, this.combo_, this.topEl, this.lane, this.hintEl, this.dock, this.mhud, this.center, this.sheet]) root.appendChild(el);
    this.topEl.querySelector('.lvl').onclick = () => this.open('profile'); this.topEl.querySelector('.pts').onclick = () => this.open('shop');
    this.dock.querySelectorAll('button').forEach((b) => (b.onclick = () => { this.open(b.dataset.k); }));
    this.sheet.querySelector('.scrim').onclick = () => this.closeSheets(); this.sheet.querySelector('.x').onclick = () => this.closeSheets();
    this.mhud.querySelector('.quit').onclick = () => G.mini?.finish({ quit: true });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') this.closeSheets(); });
    this.toasts = []; this.refresh(); this.layout(); addEventListener('resize', () => this.layout());
  }
  blocking() { return !this.sheet.classList.contains('hidden') || !!this.center.querySelector('.card'); }
  /** Mesure le haut et le bas : la scène occupe tout le reste (le sol se pose juste au-dessus des boutons). */
  layout() { const top = this.topEl.getBoundingClientRect().bottom + 4; const bot = innerHeight - this.dock.getBoundingClientRect().top + 6; this.G.engine.setInsets(top, bot); }
  refresh() { const s = this.G.s; this.points(s.pts); this.level(levelOf(s.earned), levelProgress(s.earned)); this.dot('shop', this.G.affordable().length > 0 && !s.disc.shopSeen); }
  points(v, bump) { const el = this.topEl.querySelector('.pts'); el.querySelector('.pv').textContent = fmt(v); if (bump) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } if (!this.G.mini && this.G.affordable().length && !this.cur) this.dockPulse(); }
  dockPulse() { const b = this.dock.querySelector('[data-k="shop"]'); if (this.G.s.disc.shopSeen && !b.classList.contains('on')) { const n = this.G.affordable().length; if (n > (this.lastAff || 0)) b.classList.add('on'); this.lastAff = n; } else if (!this.G.s.disc.shopSeen) b.classList.add('on'); }
  level(L, p) { this.topEl.querySelector('.ln').textContent = L; this.topEl.querySelector('.fg').style.strokeDashoffset = String(144.5 * (1 - clamp(p))); }
  stageBar() {}
  dot(k, on) { this.dock.querySelector(`[data-k="${k}"]`)?.classList.toggle('on', !!on); }

  // ---------- Retours visuels ----------
  /** Onomatopée de bande dessinée à l'endroit du choc ; taille selon la force. */
  word(text, p, k = 0.5, color = '#ff6fae') { if (!p || p.z > 1) return; const el = $(`<b class="word">${esc(text)}</b>`); el.style.left = `${clamp(p.x, 50, innerWidth - 50)}px`; el.style.top = `${clamp(p.y, 90, innerHeight - 120)}px`; el.style.setProperty('--c', color); el.style.setProperty('--s', String(0.7 + k * 1.1)); el.style.setProperty('--r', `${rand(-14, 14)}deg`); this.fxl.appendChild(el); setTimeout(() => el.remove(), 900); }
  pop(text, p, label) { if (!p) return; const now = performance.now(); const n = +String(text).replace(/[^0-9]/g, ''); const lp = this.lastPop;
    if (!label && lp && now - lp.t < 450 && lp.el.isConnected) { lp.n += n; lp.t = now; lp.el.querySelector('b').textContent = `+${fmt(lp.n)}`; lp.el.style.animation = 'none'; void lp.el.offsetWidth; lp.el.style.animation = ''; return; } const el = $(`<div class="popn"><b>${esc(text)}</b>${label ? `<i>${esc(label)}</i>` : ''}</div>`); el.style.left = `${clamp(p.x, 70, innerWidth - 70)}px`; el.style.top = `${clamp(p.y, 100, innerHeight - 140)}px`; this.fxl.appendChild(el); setTimeout(() => el.remove(), 1300); if (!label) this.lastPop = { el, t: now, n }; }
  combo(n, mult) { const el = this.combo_; el.querySelector('b').textContent = `COMBO ×${n}`; el.querySelector('i').textContent = `points ×${String(Math.round(mult * 10) / 10).replace('.', ',')}`; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); el.style.setProperty('--h', String(Math.min(n, 12) * 18)); clearTimeout(this.comboT); this.comboT = setTimeout(() => el.classList.remove('show'), 1500); }
  say(text, sec = 2) { const b = this.bubble; b.querySelector('span').textContent = text; b.classList.add('show'); clearTimeout(this.sayT); this.sayT = setTimeout(() => b.classList.remove('show'), sec * 1000); }
  updateBubble(p) { if (!p) return; const b = this.bubble; const w = b.offsetWidth || 120; b.style.transform = `translate(${clamp(p.x - w / 2, 8, innerWidth - w - 8)}px, ${clamp(p.y - 64, 70, innerHeight - 200)}px)`; }
  toast(text, icon = 'sparkle', cls = '') {
    const el = $(`<div class="toast ${cls}"><span class="ti">${ICON[icon] || ICON.sparkle}</span><span>${text}</span></div>`); this.lane.appendChild(el); this.toasts.push(el);
    while (this.toasts.length > 2) this.toasts.shift().remove(); setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); this.toasts = this.toasts.filter((x) => x !== el); }, 350); }, 2400);
  }
  discovery(name, pts) { this.toast(`<small>Découverte</small> ${esc(name)} <b>+${pts}</b>`, 'sparkle', 'disc'); if (this.hintKey !== 'potion' || name === 'Première potion') this.hint(null); }
  hint(text, icon = 'hand') { const h = this.hintEl; if (!text) { h.classList.remove('show'); this.hintKey = null; return; } this.hintKey = icon; h.innerHTML = `<span class="hi">${ICON[icon] || ''}</span>${esc(text)}`; h.classList.add('show'); }
  banner(title, sub, cls = '') { const el = $(`<div class="banner ${cls}"><b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div>`); this.center.appendChild(el); setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 2300); }
  stageBanner(st, line) { const el = $(`<div class="banner stage st${st.n}"><small>Stade ${st.n} / 6</small><b>${esc(st.name)}</b><span>${esc(line || st.desc)}</span></div>`); this.center.appendChild(el); setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 500); }, 3600); }
  countdown() { const el = $('<div class="count">Prêt ?</div>'); this.center.appendChild(el); setTimeout(() => { el.textContent = 'GO !'; el.classList.add('go'); audio.play('perfect'); }, 650); setTimeout(() => el.remove(), 1300); }

  // ---------- Mini-jeux ----------
  enterMini(id) { document.body.classList.add('inmini'); this.mhud.classList.remove('hidden'); this.mhud.dataset.g = id; this.dock.classList.add('hidden'); this.hint(null); this.bubble.classList.remove('show'); }
  exitMini() { document.body.classList.remove('inmini'); this.mhud.classList.add('hidden'); this.dock.classList.remove('hidden'); this.center.innerHTML = ''; this.refresh(); }
  hud(o) {
    const m = this.mhud; const t = m.querySelector('.mtime'); t.textContent = o.time != null ? `${Math.ceil(o.time)} s` : o.label || ''; t.classList.toggle('low', o.time != null && o.time < 5);
    m.querySelector('.mscore').textContent = fmt(o.score); m.querySelector('.msub').textContent = o.dist || o.streak || ''; m.querySelector('.mhint').textContent = o.hint || '';
    const g = m.querySelector('.gauge'); g.classList.toggle('hidden', o.gauge == null); if (o.gauge != null) { g.firstChild.style.width = `${Math.round(o.gauge * 100)}%`; g.classList.toggle('full', o.gauge >= 1); }
  }
  endCard(r, again, back) {
    const g = GAMES[r.id]; const extra = r.id === 'boxe' ? `Meilleur combo ×${r.combo || 0} · ${r.supers || 0} super coup${r.supers > 1 ? 's' : ''}` : r.id === 'baseball' ? `Plus long coup : ${r.best || 0} m` : `${r.baskets || 0} panier${r.baskets > 1 ? 's' : ''} · série ×${r.streak || 0}`;
    const el = $(`<div class="card end"><div class="eic">${ICON[g.icon]}</div><h3>${esc(g.name)}</h3><div class="big">${fmt(r.score)}</div>${r.rec ? '<div class="rec">Nouveau record !</div>' : `<div class="old">Record : ${fmt(r.old)}</div>`}<p>${esc(extra)}</p><div class="gain">${ICON.star}+${fmt(r.pts)} points</div><div class="row"><button class="btn ghost" data-a="back">Retour</button><button class="btn" data-a="again">Rejouer</button></div></div>`);
    this.center.appendChild(el); el.querySelector('[data-a="again"]').onclick = () => { audio.play('tap'); el.remove(); again(); }; el.querySelector('[data-a="back"]').onclick = () => { audio.play('tap'); el.remove(); back(); };
  }
  warning(go) { const el = $(`<div class="card warn"><div class="eic">${ICON.warn}</div><h3>LITTLE MONSTER</h3><p>Un petit monstre tout mignon, une chambre, tes doigts.<br>Plus tu joues avec lui, plus il se transforme. <b>Horreur stylisée</b> : déconseillé aux plus jeunes et aux personnes sensibles.</p><button class="btn">Jouer</button></div>`); this.center.appendChild(el); el.querySelector('button').onclick = () => { el.remove(); go(); }; }

  // ---------- Feuilles : boutique, mini-jeux, inventaire, profil ----------
  open(k, tab) { if (this.G.mini) return; audio.play('open'); this.cur = k; this.tab = tab || this.tab || 'jeu'; this.sheet.classList.remove('hidden'); this.sheet.dataset.k = k; this.dot(k, false); if (k === 'shop') { this.G.s.disc.shopSeen = 1; this.lastAff = this.G.affordable().length; } this.renderSheet(); }
  closeSheets() { if (this.sheet.classList.contains('hidden')) return; audio.play('close'); this.sheet.classList.add('hidden'); this.cur = null; this.G.save(); }
  renderSheet() {
    const k = this.cur, G = this.G, s = G.s, L = G.level; const h = this.sheet.querySelector('h2'), tabs = this.sheet.querySelector('.tabs'), body = this.sheet.querySelector('.body'); tabs.innerHTML = ''; tabs.classList.toggle('hidden', k !== 'shop');
    if (k === 'shop') {
      h.innerHTML = `Boutique <span class="hpts">${ICON.star}${fmt(s.pts)}</span>`; tabs.innerHTML = CATS.map((c) => `<button data-t="${c.id}" class="${c.id === this.tab ? 'on' : ''}">${c.name}</button>`).join(''); tabs.querySelectorAll('button').forEach((b) => (b.onclick = () => { this.tab = b.dataset.t; audio.play('tap'); this.renderSheet(); }));
      body.innerHTML = `<div class="grid">${SHOP.filter((i) => i.cat === this.tab).map((i) => this.itemCard(i)).join('')}</div>`;
      body.querySelectorAll('[data-buy]').forEach((b) => (b.onclick = () => { const id = b.dataset.buy; if (G.buy(id)) { const it = byId(id); this.renderSheet(); if (it.cat === 'objet' || it.cat === 'potion') setTimeout(() => this.closeSheets(), 250); if (it.cat === 'potion') setTimeout(() => G.usePotion(id), 400); if (it.cat === 'jeu') this.toast(`${it.name} débloqué : touche Jouer !`, it.icon); } else { b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 400); } }));
      body.querySelectorAll('[data-play]').forEach((b) => (b.onclick = () => G.startMini(b.dataset.play)));
    } else if (k === 'games') {
      h.textContent = 'Mini-jeux';
      body.innerHTML = `<div class="glist">${Object.keys(GAMES).map((id) => { const it = byId(id), g = GAMES[id]; const own = G.has(id); const rec = s.rec[id] || 0; const lock = it.lvl > L;
        return `<div class="gcard ${own ? '' : 'locked'}"><div class="gi" style="--c:${ICOL.jeu}">${ICON[g.icon]}</div><div class="gt"><b>${g.name}</b><span>${esc(it.desc)}</span>${own ? `<small>Record : ${fmt(rec)}${id === 'baseball' && s.rec.bbDist ? ` · ${s.rec.bbDist} m` : ''}</small>` : ''}</div>${own ? `<button class="btn" data-play="${id}">Jouer</button>` : lock ? `<span class="lock">${ICON.lock}Niv. ${it.lvl}</span>` : `<button class="btn buy" data-buy="${id}">${ICON.star}${fmt(it.price)}</button>`}</div>`; }).join('')}
        ${['Flipper', 'Chambre du chaos'].map((n) => `<div class="gcard soon"><div class="gi" style="--c:#c9a8ff">${ICON.lock}</div><div class="gt"><b>${n}</b><span>Bientôt.</span></div></div>`).join('')}</div>`;
      body.querySelectorAll('[data-play]').forEach((b) => (b.onclick = () => G.startMini(b.dataset.play)));
      body.querySelectorAll('[data-buy]').forEach((b) => (b.onclick = () => { if (G.buy(b.dataset.buy)) this.renderSheet(); }));
    } else if (k === 'inv') {
      h.textContent = 'Inventaire'; const objs = SHOP.filter((i) => i.cat === 'objet' && s.owned[i.id]); const pots = SHOP.filter((i) => i.cat === 'potion' && s.potions[i.id] > 0); const ups = SHOP.filter((i) => i.cat === 'amelio' && s.owned[i.id]);
      const empty = !objs.length && !pots.length && !ups.length;
      body.innerHTML = empty ? '<p class="empty">Rien pour l\'instant. Gagne des points en jouant avec lui, puis passe à la boutique.</p><button class="btn wide" data-go="shop">Ouvrir la boutique</button>' :
        `${objs.length ? `<h4>Objets</h4><div class="inv">${objs.map((i) => { const on = !!this.G.props.find(i.id); return `<div class="irow"><span class="ii" style="--c:${ICOL.objet}">${ICON[i.icon]}</span><b>${i.name}</b><button class="tog ${on ? 'on' : ''}" data-place="${i.id}">${on ? 'Dans la chambre' : 'Rangé'}</button></div>`; }).join('')}</div>` : ''}
         ${pots.length ? `<h4>Potions <small>elle tombe dans la chambre : glisse-la sur lui</small></h4><div class="inv">${pots.map((i) => `<div class="irow"><span class="ii" style="--c:${i.color}">${ICON.potion}</span><b>${i.name} <small>×${s.potions[i.id]}</small></b><button class="btn sm" data-use="${i.id}">Utiliser</button></div>`).join('')}</div>` : ''}
         ${ups.length ? `<h4>Améliorations</h4><div class="inv">${ups.map((i) => `<div class="irow"><span class="ii" style="--c:${ICOL.amelio}">${ICON[i.icon]}</span><b>${i.name}<small>${esc(i.desc)}</small></b></div>`).join('')}</div>` : ''}`;
      body.querySelectorAll('[data-place]').forEach((b) => (b.onclick = () => { G.togglePlace(b.dataset.place); this.renderSheet(); }));
      body.querySelectorAll('[data-use]').forEach((b) => (b.onclick = () => { this.closeSheets(); G.usePotion(b.dataset.use); }));
      body.querySelector('[data-go]')?.addEventListener('click', () => this.open('shop', 'objet'));
    } else if (k === 'profile') {
      const st = STAGES[G.stage - 1]; const m = G.meta.settings; const r = s.rec; const nx = xpFor(L + 1) - s.earned;
      h.textContent = 'Profil';
      body.innerHTML = `<div class="prof"><div class="pl"><b>Niveau ${L}</b><span>${fmt(nx)} points avant le niveau ${L + 1}</span><div class="bar"><i style="width:${Math.round(levelProgress(s.earned) * 100)}%"></i></div></div>
        <div class="pl st"><b>Stade ${st.n} · ${st.name}</b><span>${esc(st.desc)}</span>${st.n < 6 ? `<div class="bar pink"><i style="width:${Math.round(stageProgress(s.trauma) * 100)}%"></i></div>` : ''}</div>
        <h4>Records</h4><div class="recs">${[['Choc', r.impact ? `${r.impact} km/h` : '—'], ['Combo', r.combo ? `×${r.combo}` : '—'], ['Vol', r.air ? `${String(r.air).replace('.', ',')} s` : '—'], ['Boxe', r.boxe ? fmt(r.boxe) : '—'], ['Baseball', r.bbDist ? `${r.bbDist} m` : '—'], ['Basket', r.basket ? fmt(r.basket) : '—']].map(([a, b]) => `<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>
        <h4>Réglages</h4><div class="sets"><label>Musique<input type="range" min="0" max="1" step="0.05" value="${m.music}" data-s="music"></label><label>Effets<input type="range" min="0" max="1" step="0.05" value="${m.sfx}" data-s="sfx"></label>
        <label class="ck">Vibrations<input type="checkbox" ${m.haptics ? 'checked' : ''} data-s="haptics"></label><label class="ck">Ralentis et secousses<input type="checkbox" ${m.motion ? 'checked' : ''} data-s="motion"></label></div>
        <button class="btn ghost wide danger" data-reset>Tout recommencer</button></div>`;
      body.querySelectorAll('[data-s]').forEach((i) => (i.oninput = () => { const k2 = i.dataset.s; m[k2] = i.type === 'checkbox' ? i.checked : +i.value; audio.setVolumes(m.music, m.sfx); setHaptics(m.haptics); G.engine.motion = m.motion; G.saveMeta?.(); }));
      const rb = body.querySelector('[data-reset]'); rb.onclick = () => { if (rb.dataset.sure) G.reset(); else { rb.dataset.sure = 1; rb.textContent = 'Sûr ? Il sera perdu à jamais. Touche encore.'; } };
    }
    body.scrollTop = 0;
  }
  itemCard(i) {
    const G = this.G, s = G.s, L = G.level; const owned = i.cat !== 'potion' && s.owned[i.id]; const lock = i.lvl > L; const poor = s.pts < i.price; const col = i.color || ICOL[i.cat];
    const btn = owned ? (i.cat === 'jeu' ? `<button class="btn sm" data-play="${i.id}">Jouer</button>` : '<span class="own">Acquis</span>') : lock ? `<span class="lock">${ICON.lock}Niv. ${i.lvl}</span>` : `<button class="btn sm buy ${poor ? 'poor' : ''}" data-buy="${i.id}">${ICON.star}${fmt(i.price)}</button>`;
    return `<div class="item ${lock ? 'locked' : ''} ${owned ? 'owned' : ''}"><span class="ii" style="--c:${col}">${ICON[i.icon]}</span><b>${esc(i.name)}${i.qty ? ` <small>×${i.qty}</small>` : ''}</b><p>${esc(i.desc)}</p>${btn}</div>`;
  }
}
