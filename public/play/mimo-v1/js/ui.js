// Interface : quatre éléments seulement. Niveau (haut gauche), points (haut droite), inventaire (bas gauche),
// boutique (bas droite). Le reste de l'écran est à la chambre et à Mimo. Une seule bulle, un seul message à la fois.
import { ICON } from './icons.js';
import { SHOP, UPGRADES, byId, levelOf, levelProg, levelNeed, stageOf, hourOf } from './data.js';
import { PARTS } from './mimo.js';
import { audio } from './audio.js';
import { setHaptics } from './haptics.js';
import { drawPreview, initCanvas } from './previews.js';
import { fmt, clamp } from './util.js';

const $ = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export class UI {
  init(G) {
    this.G = G; const root = document.getElementById('ui'); root.innerHTML = ''; this.root = root; this.q = []; this.cq = [];
    this.lvlEl = $(`<button class="lvl" aria-label="Niveau"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17"/><circle class="fg" cx="20" cy="20" r="17"/></svg><b>1</b></button>`);
    this.ptsEl = $(`<div class="pts" aria-label="Points"><span class="ci">${ICON.coin}</span><b>0</b></div>`);
    this.invB = $(`<button class="rb inv" aria-label="Inventaire">${ICON.box}<span>Inventaire</span><i class="dot"></i></button>`);
    this.shopB = $(`<button class="rb shop" aria-label="Boutique">${ICON.bag}<span>Boutique</span><i class="dot"></i></button>`);
    this.fxl = $('<div class="fxl"></div>'); this.bubble = $('<div class="bubble"><span></span></div>'); this.lane = $('<div class="lane"></div>'); this.center = $('<div class="center"></div>'); this.hintEl = $('<div class="hint"></div>'); this.fadeEl = $('<div class="fade"></div>');
    this.sheet = $(`<div class="sheetwrap hidden"><div class="scrim"></div><section class="sheet" role="dialog"><header><h2></h2><button class="x" aria-label="Fermer">${ICON.close}</button></header><div class="body"></div></section></div>`);
    for (const el of [this.fxl, this.bubble, this.lane, this.hintEl, this.lvlEl, this.ptsEl, this.invB, this.shopB, this.center, this.fadeEl, this.sheet]) root.appendChild(el);
    this.lvlEl.onclick = () => this.open('inv'); this.invB.onclick = () => this.open('inv'); this.shopB.onclick = () => this.open('shop');
    this.sheet.querySelector('.scrim').onclick = () => this.close(); this.sheet.querySelector('.x').onclick = () => this.close(); addEventListener('keydown', (e) => { if (e.key === 'Escape') this.close(); });
    this.refresh(); this.layout(); addEventListener('resize', () => this.layout());
  }
  blocking() { return !this.sheet.classList.contains('hidden') || !!this.center.querySelector('.card'); }
  layout() { const top = this.lvlEl.getBoundingClientRect().bottom + 6; const bot = innerHeight - Math.min(this.invB.getBoundingClientRect().top, this.shopB.getBoundingClientRect().top) - 34; this.G.E.setInsets(top, Math.max(30, bot)); }
  refresh() { this.points(); this.level(); this.shopB.classList.toggle('on', !!this.nudged && !this.G.s.disc.shopSeen); this.invB.classList.toggle('on', this.upgradable()); }
  upgradable() { const s = this.G.s; return Object.keys(UPGRADES).some((id) => s.owned[id] && UPGRADES[id][(s.lv[id] || 1) - 1] && s.pts >= UPGRADES[id][(s.lv[id] || 1) - 1].price); }
  points(bump) { const el = this.ptsEl; el.querySelector('b').textContent = fmt(this.G.s.pts); if (bump) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } }
  level() { const s = this.G.s; this.lvlEl.querySelector('b').textContent = String(levelOf(s.earned)); this.lvlEl.querySelector('.fg').style.strokeDashoffset = String(106.8 * (1 - levelProg(s.earned))); }
  nudge() { this.nudged = true; this.refresh(); }

  // ---------- Retours ----------
  pop(text, p, label) {
    if (!p || p.z > 1) return; const now = performance.now(); const lp = this.lastPop; const n = +String(text).replace(/[^0-9]/g, '');
    if (lp && now - lp.t < 650 && lp.el.isConnected && Math.abs(lp.x - p.x) < 120) { lp.n += n; lp.t = now; lp.el.querySelector('b').textContent = `+${fmt(lp.n)}`; lp.el.style.animation = 'none'; void lp.el.offsetWidth; lp.el.style.animation = ''; return; }
    this.fxl.querySelectorAll('.popn').forEach((e, i, all) => { if (all.length >= 2 && i === 0) e.remove(); });
    const el = $(`<div class="popn"><b>${esc(text)}</b>${label ? `<i>${esc(label)}</i>` : ''}</div>`); el.style.left = `${clamp(p.x, 60, innerWidth - 60)}px`; el.style.top = `${clamp(p.y, 110, innerHeight - 160)}px`; this.fxl.appendChild(el); setTimeout(() => el.remove(), 1300); this.lastPop = { el, t: now, n, x: p.x };
  }
  say(text, sec = 2) { const b = this.bubble; b.querySelector('span').textContent = text; b.classList.add('show'); clearTimeout(this.sayT); this.sayT = setTimeout(() => b.classList.remove('show'), sec * 1000); }
  bubbleAt(p) { if (!p) return; const b = this.bubble; const w = b.offsetWidth || 140, h = b.offsetHeight || 40; const x = clamp(p.x - w / 2, 10, innerWidth - w - 10), y = clamp(p.y - h - 10, 96, innerHeight - 200); b.style.transform = `translate(${x}px, ${y}px)`; }
  toast(html, icon = 'sparkle') { this.q.push({ html, icon }); if (this.q.length > 3) this.q.splice(1, 1); if (!this.toastOn) this.nextToast(); }
  nextToast() { const m = this.q.shift(); if (!m) { this.toastOn = false; return; } this.toastOn = true; const el = $(`<div class="toast"><span class="ti">${ICON[m.icon] || ICON.sparkle}</span><span>${m.html}</span></div>`); this.lane.appendChild(el); setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); this.nextToast(); }, 300); }, this.q.length ? 1800 : 2600); }
  /** Indication courte, en haut, jamais sur Mimo. hint(null, null, texte) l'efface seulement si c'est encore elle. */
  hint(text, icon, ifText) { const h = this.hintEl; if (!text) { if (!ifText || h.dataset.t === ifText) h.classList.remove('show'); return; } h.dataset.t = text; h.innerHTML = `<span class="hi">${ICON[icon] || ICON.hand}</span>${esc(text)}`; h.classList.add('show'); }
  banner(title, sub) { this.cq.push({ title, sub }); if (!this.cOn) this.nextBanner(); }
  nextBanner() { const m = this.cq.shift(); if (!m) { this.cOn = false; return; } this.cOn = true; const el = $(`<div class="banner"><b>${esc(m.title)}</b>${m.sub ? `<span>${esc(m.sub)}</span>` : ''}</div>`); this.center.appendChild(el); setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); this.nextBanner(); }, 400); }, 2300); }
  /** Petits « z » qui montent quand Mimo dort. */
  zzz(p) { if (!p || p.z > 1) return; const el = $('<b class="zz">z</b>'); el.style.left = `${clamp(p.x + 24, 20, innerWidth - 20)}px`; el.style.top = `${clamp(p.y - 10, 100, innerHeight - 140)}px`; this.fxl.appendChild(el); setTimeout(() => el.remove(), 2400); }
  fade(on) { this.fadeEl.classList.toggle('show', on); }
  welcome(go) { const el = $(`<div class="card welcome"><div class="face"></div><h1>MIMO</h1><p>Une petite mascotte en mousse, en tissu et en rivets. Sa chambre, tes machines… et ce qu'elles lui font.</p><p class="warnc">Horreur cartoon : du sang gicle quand les machines s'en prennent à Mimo. Tu peux le désactiver dans l'inventaire.</p><button class="btn">Jouer</button></div>`); this.center.appendChild(el); el.querySelector('button').onclick = () => { el.remove(); go(); }; }

  // ---------- Fiches : boutique et inventaire ----------
  open(k) { audio.play('open'); this.cur = k; this.sheet.classList.remove('hidden'); this.sheet.dataset.k = k; if (k === 'shop') { this.G.s.disc.shopSeen = 1; this.hint(null); } this.render(); this.refresh(); }
  close() { if (this.sheet.classList.contains('hidden')) return; audio.play('close'); this.sheet.classList.add('hidden'); this.cur = null; cancelAnimationFrame(this.raf); this.G.save(); this.refresh(); }
  render() {
    const G = this.G, s = G.s, k = this.cur; const h = this.sheet.querySelector('h2'), body = this.sheet.querySelector('.body');
    if (k === 'shop') {
      h.innerHTML = `Boutique <span class="hp">${ICON.coin}${fmt(s.pts)}</span>`;
      body.innerHTML = `<p class="note">Huit machines, de la plus simple à la plus élaborée. Achète-les dans l'ordre que tu veux.</p><div class="list">${SHOP.map((it) => this.card(it)).join('')}</div>`;
      body.querySelectorAll('[data-buy]').forEach((b) => (b.onclick = () => { if (G.buy(b.dataset.buy)) { this.close(); } else { b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 400); } }));
      body.querySelectorAll('[data-see]').forEach((b) => (b.onclick = () => { this.close(); this.see(b.dataset.see); }));
    } else {
      const m = s.mimo, st = stageOf(m); const parts = PARTS.filter((p) => m.parts[p] !== false).length; const lv = levelOf(s.earned); const hr = Math.floor(hourOf(s.f));
      h.textContent = 'Inventaire';
      const bar = (label, v, col) => `<div class="mbar"><span>${label}</span><div class="bar"><i style="width:${Math.round(clamp(v) * 100)}%;background:${col}"></i></div></div>`;
      body.innerHTML = `<div class="mcard"><div class="mtop"><b>Mimo</b><span class="stage s-${st.id}">${st.name}</span></div>
        ${bar('Tissu', 1 - m.wear, '#ffd36b')}${bar('Forme', 1 - clamp(m.flat + m.squeeze), '#ff9fc8')}${bar(`Pièces ${parts}/5`, parts / 5, '#7fc8ff')}${bar('Mousse', m.foam, '#9fe39a')}
        <small>${m.recycled ? `Refait ${m.gen - 1} fois en matière recyclée · ` : ''}${m.patches ? `${m.patches} pièce${m.patches > 1 ? 's' : ''} de tissu cousue${m.patches > 1 ? 's' : ''} · ` : ''}Jour ${s.day} · ${String(hr).padStart(2, '0')} h</small></div>
        <div class="lvrow"><b>Niveau ${lv}</b><div class="bar"><i style="width:${Math.round(levelProg(s.earned) * 100)}%"></i></div><small>${fmt(s.earned)} / ${fmt(levelNeed(lv))} points gagnés · un cadeau à chaque niveau</small></div>
        <h4>Mes machines</h4>${Object.keys(s.owned).length ? `<div class="list">${SHOP.filter((it) => s.owned[it.id]).map((it) => this.invRow(it)).join('')}</div>` : '<p class="note">Aucune pour l\'instant : la boutique t\'attend.</p>'}
        ${s.basket?.length ? `<p class="note">${ICON.sew} Dans le panier de la couseuse : ${s.basket.length} pièce${s.basket.length > 1 ? 's' : ''}.</p>` : ''}${s.owned.recycleur ? `<p class="note">${ICON.recycle} Matière dans le recycleur : ${s.stock || 0}.</p>` : ''}
        <h4>Réglages</h4><div class="sets"><label>Musique<input type="range" min="0" max="1" step="0.05" value="${G.meta.settings.music}" data-s="music"></label><label>Sons<input type="range" min="0" max="1" step="0.05" value="${G.meta.settings.sfx}" data-s="sfx"></label><label class="ck">Vibrations<input type="checkbox" ${G.meta.settings.haptics ? 'checked' : ''} data-s="haptics"></label><label class="ck">Sang<input type="checkbox" ${G.meta.settings.gore !== false ? 'checked' : ''} data-s="gore"></label></div>
        <button class="btn ghost wide danger" data-reset>Tout recommencer</button>`;
      body.querySelectorAll('[data-up]').forEach((b) => (b.onclick = () => { if (G.upgrade(b.dataset.up)) this.render(); else { b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 400); } }));
      body.querySelectorAll('[data-see]').forEach((b) => (b.onclick = () => { this.close(); this.see(b.dataset.see); }));
      body.querySelectorAll('[data-s]').forEach((i) => (i.oninput = () => { const st2 = G.meta.settings; st2[i.dataset.s] = i.type === 'checkbox' ? i.checked : +i.value; audio.setVolumes(st2.music, st2.sfx); setHaptics(st2.haptics); if (i.dataset.s === 'gore') G.setGore(i.checked); G.saveMeta?.(); }));
      const rb = body.querySelector('[data-reset]'); rb.onclick = () => { if (rb.dataset.sure) G.reset(); else { rb.dataset.sure = 1; rb.textContent = 'Sûr ? Tout sera effacé. Touche encore.'; } };
    }
    body.scrollTop = 0; this.previews();
  }
  card(it) {
    const s = this.G.s, own = !!s.owned[it.id], poor = s.pts < it.price;
    const act = own ? `<button class="btn sm ghost" data-see="${it.id}">${ICON.eye}Voir</button>` : poor ? `<div class="save"><div class="bar"><i style="width:${Math.round(clamp(s.pts / it.price) * 100)}%"></i></div><small>${ICON.coin}${fmt(it.price)} · encore ${fmt(it.price - s.pts)}</small></div>` : `<button class="btn sm" data-buy="${it.id}">${ICON.coin}${fmt(it.price)}</button>`;
    return `<div class="item ${own ? 'own' : ''} ${poor && !own ? 'poor' : ''}"><canvas class="pv" data-pv="${it.id}"></canvas><div class="it"><b>${esc(it.name)}</b><p>${esc(it.desc)}</p>${act}</div></div>`;
  }
  invRow(it) {
    const s = this.G.s, lv = s.lv[it.id] || 1, ups = UPGRADES[it.id] || [], u = ups[lv - 1];
    return `<div class="item inv"><canvas class="pv sm" data-pv="${it.id}"></canvas><div class="it"><b>${esc(it.name)}</b><small>Niveau ${lv}/${ups.length + 1}${u ? ` · prochain : <em>${esc(u.name)}</em>` : ' · maximum'}</small>${u ? `<p>${esc(u.desc)}</p>` : ''}<div class="row"><button class="btn sm ghost" data-see="${it.id}">${ICON.eye}Voir</button>${u ? `<button class="btn sm ${s.pts < u.price ? 'poor' : ''}" data-up="${it.id}">${ICON.up}${fmt(u.price)}</button>` : ''}</div></div></div>`;
  }
  /** Fait glisser la vue jusqu'à une machine. */
  see(id) { const it = byId(id); this.G.E.camTX = id === 'convoyeur' ? 2.6 : it.x; this.G.panT = this.G.time + 4; this.G.mach[id].wiggle = 0.5; }
  previews() { cancelAnimationFrame(this.raf); const cvs = [...this.sheet.querySelectorAll('canvas[data-pv]')]; cvs.forEach(initCanvas); const t0 = performance.now(); const loop = (now) => { if (this.sheet.classList.contains('hidden')) return; const t = (now - t0) / 1000; for (const cv of cvs) { const r = cv.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue; drawPreview(cv, cv.dataset.pv, t); } this.raf = requestAnimationFrame(loop); }; this.raf = requestAnimationFrame(loop); }
}
