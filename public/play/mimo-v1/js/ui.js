// Interface : cinq éléments seulement, toujours au même endroit.
//   Haut : niveau (gauche), jour et moment de la journée avec « Demain » (à côté), points (droite).
//   Bas : Inventaire (gauche), Mini-jeux (centre, plus gros), Boutique (droite).
// Le reste de l'écran est à la chambre et à Mimo. Une seule bulle, un seul message à la fois.
import { ICON } from './icons.js';
import { SHOP, UPGRADES, byId, levelOf, levelProg, levelNeed, stageOf, hourOf, phaseOf, GAMES } from './data.js';
import { PARTS } from './mimo.js';
import { audio } from './audio.js';
import { setHaptics } from './haptics.js';
import { drawPreview, initCanvas } from './previews.js';
import { fmt, clamp } from './util.js';

const $ = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const STAGES = [['neuf', 'Neuf'], ['use', 'Usé'], ['deforme', 'Déformé'], ['demonte', 'Détérioré'], ['fragmente', 'Fragmenté'], ['recycle', 'Résidu']];
const GCOL = { punch: ['#ff8a9e', '#ff5a7a'], basket: ['#ffb36b', '#ff8a3d'], baseball: ['#8fdc8a', '#3fbf6a'], bowling: ['#9ab8ff', '#5a86ff'], flipper: ['#d79bff', '#a35aff'] };

export class UI {
  init(G) {
    this.G = G; const root = document.getElementById('ui'); root.innerHTML = ''; this.root = root; this.q = []; this.cq = [];
    this.lvlEl = $(`<button class="lvl" aria-label="Niveau"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17"/><circle class="fg" cx="20" cy="20" r="17"/></svg><b>1</b></button>`);
    this.dayEl = $(`<div class="day"><span class="di"></span><span class="dt"><b></b><small></small></span><button class="skip" aria-label="Passer à demain">${ICON.skip}<span>Demain</span></button></div>`);
    this.ptsEl = $(`<div class="pts" aria-label="Points"><span class="ci">${ICON.coin}</span><b>0</b></div>`);
    this.invB = $(`<button class="rb inv" aria-label="Inventaire">${ICON.box}<span>Inventaire</span><i class="dot"></i></button>`);
    this.playB = $(`<button class="rb play" aria-label="Mini-jeux">${ICON.play}<span>Mini-jeux</span><i class="dot"></i></button>`);
    this.shopB = $(`<button class="rb shop" aria-label="Boutique">${ICON.bag}<span>Boutique</span><i class="dot"></i></button>`);
    this.fxl = $('<div class="fxl"></div>'); this.bubble = $('<div class="bubble"><span></span></div>'); this.lane = $('<div class="lane"></div>'); this.center = $('<div class="center"></div>'); this.hintEl = $('<div class="hint"></div>'); this.fadeEl = $('<div class="fade"></div>');
    this.mhud = $(`<div class="mhud"><button class="mq" aria-label="Quitter le mini-jeu">${ICON.back}</button><div class="mt"><b></b><small></small></div><div class="ms"><span class="ci">${ICON.coin}</span><b>0</b></div><div class="msub"></div><div class="mhint"></div><div class="gauge"><i></i></div></div>`);
    this.sheet = $(`<div class="sheetwrap hidden"><div class="scrim"></div><section class="sheet" role="dialog"><header><h2></h2><button class="x" aria-label="Fermer">${ICON.close}</button></header><nav class="tabs hidden"></nav><div class="body"></div></section></div>`);
    for (const el of [this.fxl, this.bubble, this.lane, this.hintEl, this.lvlEl, this.dayEl, this.ptsEl, this.invB, this.playB, this.shopB, this.mhud, this.center, this.fadeEl, this.sheet]) root.appendChild(el);
    this.lvlEl.onclick = () => this.open('inv'); this.invB.onclick = () => this.open('inv'); this.shopB.onclick = () => this.open('shop'); this.playB.onclick = () => this.open('games');
    this.dayEl.querySelector('.skip').onclick = () => this.skipTap(); this.mhud.querySelector('.mq').onclick = () => this.quitTap();
    this.sheet.querySelector('.scrim').onclick = () => this.close(); this.sheet.querySelector('.x').onclick = () => this.close(); addEventListener('keydown', (e) => { if (e.key === 'Escape') this.close(); });
    // Un doigt encore posé ne doit pas valider un bouton de la carte de fin : on suit l'état des pointeurs
    this.down = 0; addEventListener('pointerdown', () => this.down++, true); const up = () => { this.down = Math.max(0, this.down - 1); }; addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
    this.refresh(); this.layout(); addEventListener('resize', () => this.layout()); setInterval(() => this.phase(), 1000);
  }
  blocking() { return !this.sheet.classList.contains('hidden') || !!this.center.querySelector('.card'); }
  /** Sur un écran étroit, la pastille du jour passe sous le niveau plutôt que de toucher les points. */
  checkStack() { const b = document.body; const was = b.classList.contains('stack'); b.classList.remove('stack'); const d = this.dayEl.getBoundingClientRect(), p = this.ptsEl.getBoundingClientRect(); const st = d.right > p.left - 6; b.classList.toggle('stack', st); return st !== was; }
  layout() { this.checkStack(); const top = Math.max(this.lvlEl.getBoundingClientRect().bottom, this.dayEl.getBoundingClientRect().bottom) + 6; const bot = innerHeight - Math.min(this.invB.getBoundingClientRect().top, this.playB.getBoundingClientRect().top, this.shopB.getBoundingClientRect().top) - 34; if (!this.G.mini) this.G.E.setInsets(top, Math.max(30, bot)); }
  refresh() { this.points(); this.level(); this.phase(); const s = this.G.s; this.shopB.classList.toggle('on', (!!this.nudged.shop && !s.disc.shopSeen) || this.upgradable()); this.playB.classList.toggle('on', !!this.nudged.play && !Object.keys(s.plays || {}).length); }
  get nudged() { return (this._n ||= {}); }
  upgradable() { const s = this.G.s; return Object.keys(UPGRADES).some((id) => s.owned[id] && UPGRADES[id][(s.lv[id] || 1) - 1] && s.pts >= UPGRADES[id][(s.lv[id] || 1) - 1].price); }
  points(bump) { const el = this.ptsEl; el.querySelector('b').textContent = fmt(this.G.s.pts); if (this.checkStack()) this.layout(); if (bump) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } }
  level() { const s = this.G.s; this.lvlEl.querySelector('b').textContent = String(levelOf(s.earned)); this.lvlEl.querySelector('.fg').style.strokeDashoffset = String(106.8 * (1 - levelProg(s.earned))); }
  nudge(k = 'shop') { this.nudged[k] = true; this.refresh(); }

  // ---------- Jour et moment ----------
  phase() {
    const G = this.G, s = G.s; if (!s) return; const ph = phaseOf(s.f, G.ai?.sleep); const h = Math.floor(hourOf(s.f)); const key = `${s.day}|${ph.id}|${h}|${this.sure ? 1 : 0}`; if (key === this.phKey) return; this.phKey = key;
    this.dayEl.dataset.ph = ph.id; this.dayEl.querySelector('.di').innerHTML = ICON[ph.icon] || ICON.sun; this.dayEl.querySelector('b').textContent = `Jour ${s.day}`;
    this.dayEl.querySelector('small').textContent = this.sure ? 'Passer à demain ?' : `${ph.name} · ${String(h).padStart(2, '0')} h`;
  }
  skipTap() { if (this.G.mini || this.blocking()) return; audio.play('tap'); if (!this.sure) { this.sure = true; this.dayEl.classList.add('sure'); this.phase(); clearTimeout(this.sureT); this.sureT = setTimeout(() => { this.sure = false; this.dayEl.classList.remove('sure'); this.phase(); }, 3000); return; }
    clearTimeout(this.sureT); this.sure = false; this.dayEl.classList.remove('sure'); this.phase(); this.G.skipDay(); }

  // ---------- Retours ----------
  pop(text, p, label) {
    if (!p || p.z > 1) return; const now = performance.now(); const lp = this.lastPop; const n = +String(text).replace(/[^0-9]/g, '');
    if (lp && now - lp.t < 650 && lp.el.isConnected && Math.abs(lp.x - p.x) < 120 && !label) { lp.n += n; lp.t = now; lp.el.querySelector('b').textContent = `+${fmt(lp.n)}`; lp.el.style.animation = 'none'; void lp.el.offsetWidth; lp.el.style.animation = ''; return; }
    this.fxl.querySelectorAll('.popn').forEach((e, i, all) => { if (all.length >= 2 && i === 0) e.remove(); });
    const el = $(`<div class="popn"><b>${esc(text)}</b>${label ? `<i>${esc(label)}</i>` : ''}</div>`); el.style.left = `${clamp(p.x, 60, innerWidth - 60)}px`; el.style.top = `${clamp(p.y, 130, innerHeight - 170)}px`; this.fxl.appendChild(el); setTimeout(() => el.remove(), 1300); this.lastPop = { el, t: now, n, x: p.x };
  }
  say(text, sec = 2) { if (this.G.mini) return; const b = this.bubble; b.querySelector('span').textContent = text; b.classList.add('show'); clearTimeout(this.sayT); this.sayT = setTimeout(() => b.classList.remove('show'), sec * 1000); }
  bubbleOff() { clearTimeout(this.sayT); this.bubble.classList.remove('show'); }
  bubbleAt(p) { if (!p) return; const b = this.bubble; const w = b.offsetWidth || 140, h = b.offsetHeight || 40; const x = clamp(p.x - w / 2, 10, innerWidth - w - 10), y = clamp(p.y - h - 10, 104, innerHeight - 200); b.style.transform = `translate(${x}px, ${y}px)`; }
  toast(html, icon = 'sparkle') { this.q.push({ html, icon }); if (this.q.length > 3) this.q.splice(1, 1); if (!this.toastOn) this.nextToast(); }
  nextToast() { const m = this.q.shift(); if (!m) { this.toastOn = false; return; } this.toastOn = true; const el = $(`<div class="toast"><span class="ti">${ICON[m.icon] || ICON.sparkle}</span><span>${m.html}</span></div>`); this.lane.appendChild(el); setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); this.nextToast(); }, 300); }, this.q.length ? 1800 : 2600); }
  /** Indication courte, en haut, jamais sur Mimo. hint(null, null, texte) l'efface seulement si c'est encore elle. */
  hint(text, icon, ifText) { const h = this.hintEl; if (!text) { if (!ifText || h.dataset.t === ifText) h.classList.remove('show'); return; } h.dataset.t = text; h.innerHTML = `<span class="hi">${ICON[icon] || ICON.hand}</span><span>${esc(text)}</span>`; h.classList.add('show'); }
  banner(title, sub) { this.cq.push({ title, sub }); if (!this.cOn) this.nextBanner(); }
  nextBanner() { const m = this.cq.shift(); if (!m) { this.cOn = false; return; } this.cOn = true; const el = $(`<div class="banner"><b>${esc(m.title)}</b>${m.sub ? `<span>${esc(m.sub)}</span>` : ''}</div>`); this.center.appendChild(el); setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); this.nextBanner(); }, 400); }, 2000); }
  /** Petits « z » qui montent quand Mimo dort. */
  zzz(p) { if (!p || p.z > 1) return; const el = $('<b class="zz">z</b>'); el.style.left = `${clamp(p.x + 24, 20, innerWidth - 20)}px`; el.style.top = `${clamp(p.y - 10, 110, innerHeight - 150)}px`; this.fxl.appendChild(el); setTimeout(() => el.remove(), 2400); }
  fade(on, dur = 0.9) { this.fadeEl.style.transitionDuration = `${dur}s`; this.fadeEl.classList.toggle('show', on); this.fadeEl.classList.toggle('quick', dur < 0.5); }
  welcome(go) { const el = $(`<div class="card welcome"><div class="face"></div><h1>MIMO</h1><p>Une petite mascotte en mousse, en tissu et en rivets. Sa chambre, tes machines… et ce qu'elles lui font.</p><p class="warnc">Horreur cartoon : du sang gicle quand les machines s'en prennent à Mimo. Tu peux le désactiver dans l'inventaire.</p><button class="btn">Jouer</button></div>`); this.center.appendChild(el); el.querySelector('button').onclick = () => { el.remove(); go(); }; }

  // ---------- Mini-jeux : barre du haut (quitter, consigne, score), carte de fin ----------
  miniStart(id) { const g = GAMES[id]; document.body.classList.add('inmini'); this.bubbleOff(); this.hint(null); this.endCard?.remove(); this.endCard = null; this.mh = {}; this.mhud.dataset.g = id; this.mhud.querySelector('.mt b').textContent = g.name; this.quitSure = false; this.mhud.classList.remove('sure'); this.miniHud({ score: 0 }); }
  miniStop() { document.body.classList.remove('inmini'); this.endCard?.remove(); this.endCard = null; this.layout(); }
  miniHud(o) {
    if (this.endCard) return; const h = this.mhud, c = (this.mh ||= {}); const set = (k, sel, v, html) => { if (c[k] === v) return; c[k] = v; const el = h.querySelector(sel); if (html) el.innerHTML = v; else el.textContent = v; return el; };
    set('sub', '.mt small', o.time != null ? `${Math.ceil(o.time)} s` : o.label || ''); set('score', '.ms b', fmt(o.score || 0));
    const sb = set('x', '.msub', o.sub || ''); if (sb) sb.classList.toggle('show', !!o.sub); const hi = set('hint', '.mhint', o.hint || ''); if (hi !== undefined && !this.tmpHint) h.querySelector('.mhint').classList.toggle('show', !!o.hint);
    const gg = h.querySelector('.gauge'); gg.classList.toggle('show', o.gauge != null); if (o.gauge != null) gg.firstElementChild.style.transform = `scaleX(${o.gauge.toFixed(3)})`;
  }
  miniHint(t) { const el = this.mhud.querySelector('.mhint'); el.textContent = t; el.classList.add('show'); this.mh.hint = t; this.tmpHint = true; clearTimeout(this.mhT); this.mhT = setTimeout(() => { this.tmpHint = false; el.classList.remove('show'); this.mh.hint = null; }, 1800); }
  quitTap() { if (this.endCard) return; audio.play('tap'); if (!this.quitSure) { this.quitSure = true; this.mhud.classList.add('sure'); this.miniHint('Touche encore pour quitter (sans points)'); setTimeout(() => { this.quitSure = false; this.mhud.classList.remove('sure'); }, 2200); return; } this.G.quitMini(0); }
  miniEnd(r, replay, quit) {
    const g = GAMES[r.id]; const stats = { punch: () => `Combo max ×${r.combo || 0} · ${r.counters || 0} contre${r.counters > 1 ? 's' : ''}`, basket: () => `${r.baskets || 0} panier${r.baskets > 1 ? 's' : ''} · série de ${r.streak || 0}`, baseball: () => `Plus longue frappe : ${r.best || 0} m`, bowling: () => `${r.strikes || 0} strike${r.strikes > 1 ? 's' : ''} · ${r.spares || 0} spare${r.spares > 1 ? 's' : ''} · ${r.pins || 0} quilles`, flipper: () => `Multiplicateur atteint : ×${r.mult || 1}` }[r.id]();
    const el = $(`<div class="card endc" data-g="${r.id}"><div class="eh"><span class="gi">${ICON[g.icon]}</span><b>${esc(g.name)}</b></div>
      ${r.best && !r.first ? `<div class="rec">${ICON.trophy}Nouveau record !</div>` : ''}<div class="big">${fmt(r.score)}</div><small class="st">${esc(stats)}</small>
      <div class="gain">${ICON.coin}<b>+${fmt(r.pts)}</b><span>points pour la chambre</span></div><small class="best">${ICON.star}Record : ${fmt(r.rec)}</small>
      <div class="row2"><button class="btn ghost" data-q disabled>${ICON.back}Chambre</button><button class="btn" data-r disabled>Rejouer</button></div></div>`);
    this.center.appendChild(el); this.endCard = el; this.mhud.querySelector('.mhint').classList.remove('show'); this.mhud.querySelector('.msub').classList.remove('show'); this.mhud.querySelector('.gauge').classList.remove('show');
    const t0 = performance.now(); const arm = () => { if (!el.isConnected) return; if (performance.now() - t0 < 1200 || this.down > 0) { requestAnimationFrame(arm); return; } el.querySelectorAll('button').forEach((b) => (b.disabled = false)); el.classList.add('armed'); }; requestAnimationFrame(arm);
    el.querySelector('[data-r]').onclick = () => { audio.play('tap'); el.remove(); this.endCard = null; replay(); };
    el.querySelector('[data-q]').onclick = () => { audio.play('tap'); el.querySelectorAll('button').forEach((b) => (b.disabled = true)); quit(); };
  }

  // ---------- Fiches : mini-jeux, boutique, inventaire ----------
  open(k, tab) { if (this.G.mini || !this.G.started) return; audio.play('open'); this.cur = k; if (tab) this.tab = tab; else if (k === 'shop') this.tab = this.tab || 'machines'; this.sheet.classList.remove('hidden'); this.sheet.dataset.k = k; if (k === 'shop') { this.G.s.disc.shopSeen = 1; this.hint(null); } this.render(); this.refresh(); }
  close(silent) { if (this.sheet.classList.contains('hidden')) return; if (!silent) audio.play('close'); this.sheet.classList.add('hidden'); this.cur = null; cancelAnimationFrame(this.raf); this.G.save(); this.refresh(); }
  render() {
    const G = this.G, s = G.s, k = this.cur; const h = this.sheet.querySelector('h2'), body = this.sheet.querySelector('.body'), tabs = this.sheet.querySelector('.tabs'); tabs.classList.toggle('hidden', k !== 'shop');
    if (k === 'games') {
      h.innerHTML = `${ICON.play}Mini-jeux`;
      body.innerHTML = `<p class="note">Une mascotte en mousse, à l'image de Mimo, sert de balle. Chaque partie rapporte des points pour la chambre.</p><div class="games">${Object.entries(GAMES).map(([id, g]) => { const rec = s.rec?.[id] || 0; const [a, b] = GCOL[id]; return `<button class="gt" data-play="${id}" style="--a:${a};--b:${b}"><span class="gi">${ICON[g.icon]}</span><b>${esc(g.name)}</b><small>${esc(g.desc)}</small><span class="gr">${rec ? `${ICON.trophy}${fmt(rec)}` : 'Nouveau'}</span><span class="go">Jouer</span></button>`; }).join('')}</div>`;
      body.querySelectorAll('[data-play]').forEach((b) => (b.onclick = () => { audio.play('tap'); G.startMini(b.dataset.play); }));
    } else if (k === 'shop') {
      h.innerHTML = `Boutique <span class="hp">${ICON.coin}${fmt(s.pts)}</span>`; const nUp = this.upgradable();
      tabs.innerHTML = `<button data-t="machines" class="${this.tab === 'machines' ? 'on' : ''}">Machines</button><button data-t="upgrades" class="${this.tab === 'upgrades' ? 'on' : ''}">Améliorations${nUp ? '<i class="dot"></i>' : ''}</button>`;
      tabs.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { if (this.tab === b.dataset.t) return; this.tab = b.dataset.t; audio.play('tap'); this.render(); }));
      if (this.tab === 'upgrades') { const own = SHOP.filter((it) => s.owned[it.id]); body.innerHTML = own.length ? `<p class="note">Rends tes machines plus rapides, automatiques ou plus rentables.</p><div class="list">${own.map((it) => this.upRow(it)).join('')}</div>` : `<p class="empty">${ICON.up}<span>Achète d'abord une machine dans l'onglet Machines : ses améliorations apparaîtront ici.</span></p>`; }
      else body.innerHTML = `<p class="note">Huit machines, de la plus simple à la plus élaborée. Achète-les dans l'ordre que tu veux.</p><div class="list">${SHOP.map((it) => this.card(it)).join('')}</div>`;
      body.querySelectorAll('[data-buy]').forEach((b) => (b.onclick = () => { if (G.buy(b.dataset.buy)) { this.close(true); } else { b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 400); } }));
      body.querySelectorAll('[data-up]').forEach((b) => (b.onclick = () => { if (G.upgrade(b.dataset.up)) this.render(); else { b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 400); } }));
      body.querySelectorAll('[data-see]').forEach((b) => (b.onclick = () => { this.close(); this.see(b.dataset.see); }));
    } else {
      const m = s.mimo, st = stageOf(m); const parts = PARTS.filter((p) => m.parts[p] !== false).length; const lv = levelOf(s.earned);
      h.textContent = 'Inventaire';
      const bar = (label, v, col) => `<div class="mbar"><span>${label}</span><div class="bar"><i style="width:${Math.round(clamp(v) * 100)}%;background:${col}"></i></div></div>`;
      body.innerHTML = `<div class="mcard"><div class="mtop"><b>Mimo</b><span class="stage s-${st.id}">${st.name}</span></div>
        <div class="frise">${STAGES.map(([id, n]) => `<span class="${id === st.id ? 'on' : ''} s-${id}">${n}</span>`).join('')}</div>
        ${bar('Tissu', 1 - m.wear, '#ffd36b')}${bar('Forme', 1 - clamp(m.flat + m.squeeze), '#ff9fc8')}${bar(`Pièces ${parts}/5`, parts / 5, '#7fc8ff')}${bar('Mousse', m.foam, '#9fe39a')}
        <small>${m.recycled ? `Refait ${m.gen - 1} fois en matière recyclée · ` : ''}${m.patches ? `${m.patches} pièce${m.patches > 1 ? 's' : ''} de tissu cousue${m.patches > 1 ? 's' : ''} · ` : ''}Jour ${s.day}</small></div>
        <div class="lvrow"><b>Niveau ${lv}</b><div class="bar"><i style="width:${Math.round(levelProg(s.earned) * 100)}%"></i></div><small>${fmt(s.earned)} / ${fmt(levelNeed(lv))} points gagnés · un cadeau à chaque niveau</small></div>
        <h4>Mes machines</h4>${Object.keys(s.owned).length ? `<div class="list">${SHOP.filter((it) => s.owned[it.id]).map((it) => this.invRow(it)).join('')}</div>` : '<p class="note">Aucune pour l\'instant : la boutique t\'attend.</p>'}
        ${s.basket?.length ? `<p class="note">${ICON.sew} Dans le panier de la couseuse : ${s.basket.length} pièce${s.basket.length > 1 ? 's' : ''}.</p>` : ''}${s.owned.recycleur ? `<p class="note">${ICON.recycle} Matière dans le recycleur : ${s.stock || 0}.</p>` : ''}
        <h4>Réglages</h4><div class="sets"><label>Musique<input type="range" min="0" max="1" step="0.05" value="${G.meta.settings.music}" data-s="music"></label><label>Sons<input type="range" min="0" max="1" step="0.05" value="${G.meta.settings.sfx}" data-s="sfx"></label><label class="ck">Vibrations<input type="checkbox" ${G.meta.settings.haptics ? 'checked' : ''} data-s="haptics"></label><label class="ck">Sang<input type="checkbox" ${G.meta.settings.gore !== false ? 'checked' : ''} data-s="gore"></label></div>
        <button class="btn ghost wide danger" data-reset>Tout recommencer</button>`;
      body.querySelectorAll('[data-see]').forEach((b) => (b.onclick = () => { this.close(); this.see(b.dataset.see); }));
      body.querySelectorAll('[data-s]').forEach((i) => (i.oninput = () => { const st2 = G.meta.settings; st2[i.dataset.s] = i.type === 'checkbox' ? i.checked : +i.value; audio.setVolumes(st2.music, st2.sfx); setHaptics(st2.haptics); if (i.dataset.s === 'gore') G.setGore(i.checked); G.saveMeta?.(); }));
      const rb = body.querySelector('[data-reset]'); rb.onclick = () => { if (rb.dataset.sure) G.reset(); else { rb.dataset.sure = 1; rb.textContent = 'Sûr ? Tout sera effacé. Touche encore.'; } };
    }
    body.scrollTop = 0; this.previews();
  }
  card(it) {
    const s = this.G.s, own = !!s.owned[it.id], poor = s.pts < it.price;
    const act = own ? `<span class="owned">✓ Dans la chambre</span><button class="btn sm ghost" data-see="${it.id}">${ICON.eye}Voir</button>` : poor ? `<div class="save"><div class="bar"><i style="width:${Math.round(clamp(s.pts / it.price) * 100)}%"></i></div><small>${ICON.coin}${fmt(it.price)} · encore ${fmt(it.price - s.pts)}</small></div>` : `<button class="btn sm" data-buy="${it.id}">Acheter · ${ICON.coin}${fmt(it.price)}</button>`;
    return `<div class="item ${own ? 'own' : ''} ${poor && !own ? 'poor' : ''}"><canvas class="pv" data-pv="${it.id}"></canvas><div class="it"><b>${esc(it.name)}</b><p>${esc(it.desc)}</p><div class="row">${act}</div></div></div>`;
  }
  upRow(it) {
    const s = this.G.s, lv = s.lv[it.id] || 1, ups = UPGRADES[it.id] || [], u = ups[lv - 1];
    const pips = Array.from({ length: ups.length + 1 }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('');
    return `<div class="item inv"><canvas class="pv sm" data-pv="${it.id}"></canvas><div class="it"><b>${esc(it.name)}</b><span class="pips">${pips}</span>${u ? `<p><em>${esc(u.name)}</em> — ${esc(u.desc)}</p><button class="btn sm ${s.pts < u.price ? 'poor' : ''}" data-up="${it.id}">${ICON.up}${fmt(u.price)}</button>` : '<p>Niveau maximum atteint.</p>'}</div></div>`;
  }
  invRow(it) { const s = this.G.s, lv = s.lv[it.id] || 1, ups = UPGRADES[it.id] || []; return `<div class="item inv"><canvas class="pv sm" data-pv="${it.id}"></canvas><div class="it"><b>${esc(it.name)}</b><small>Niveau ${lv}/${ups.length + 1}</small><div class="row"><button class="btn sm ghost" data-see="${it.id}">${ICON.eye}Voir</button></div></div></div>`; }
  /** Fait glisser la vue jusqu'à une machine. */
  see(id) { const it = byId(id); this.G.E.camTX = id === 'convoyeur' ? 2.6 : it.x; this.G.panT = this.G.time + 4; this.G.mach[id].wiggle = 0.5; }
  previews() { cancelAnimationFrame(this.raf); const cvs = [...this.sheet.querySelectorAll('canvas[data-pv]')]; if (!cvs.length) return; cvs.forEach(initCanvas); const t0 = performance.now(); const loop = (now) => { if (this.sheet.classList.contains('hidden')) return; const t = (now - t0) / 1000; for (const cv of cvs) { if (!cv.isConnected) continue; const r = cv.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue; drawPreview(cv, cv.dataset.pv, t); } this.raf = requestAnimationFrame(loop); }; this.raf = requestAnimationFrame(loop); }
}
