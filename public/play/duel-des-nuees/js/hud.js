// Interface de combat : cartes joueurs (portrait, %, vies, jauge d'ultime), barre de compétences avec
// recharges animées, marqueurs au-dessus des combattants, annonces et compteur de combo.
import * as THREE from './three.js';
import { icon, UI } from './icons.js';
import { TEAM_COLORS } from './config.js';
import { keyLabel, KEYMAPS } from './input.js';
import { clamp } from './util.js';

const SKILL_KEYS = ['basic', 's1', 's2', 's3', 'dash', 'ult'];

/** Couleur du pourcentage : blanc crème, puis jaune, orange, rouge, pourpre sombre. */
function pctColor(p) {
  const stops = [[0, [255, 250, 240]], [40, [255, 226, 120]], [80, [255, 160, 70]], [120, [240, 70, 60]], [170, [150, 30, 70]]];
  for (let i = 1; i < stops.length; i++) {
    if (p <= stops[i][0]) {
      const [a, ca] = stops[i - 1], [b, cb] = stops[i], k = (p - a) / (b - a);
      return `rgb(${ca.map((v, j) => Math.round(v + (cb[j] - v) * k)).join(',')})`;
    }
  }
  return 'rgb(150,30,70)';
}

export class HUD {
  constructor(root, stage) {
    this.root = root;
    this.stage = stage;
    this.el = document.createElement('div');
    this.el.className = 'hud';
    this.el.innerHTML = `
      <div class="hud-cards"></div>
      <div class="hud-markers"></div>
      <div class="hud-pops"></div>
      <div class="announce"></div>
      <div class="flash"></div>
      <div class="vignette"></div>
      <div class="training-hint"></div>
      <div class="rotate-hint">${UI.rotate}<span>Tournez l’appareil à l’horizontale pour plus de confort</span></div>`;
    root.appendChild(this.el);
    this.cardsEl = this.el.querySelector('.hud-cards');
    this.markersEl = this.el.querySelector('.hud-markers');
    this.popsEl = this.el.querySelector('.hud-pops');
    this.announceEl = this.el.querySelector('.announce');
    this.flashEl = this.el.querySelector('.flash');
    this.vigEl = this.el.querySelector('.vignette');
    this.hintEl = this.el.querySelector('.training-hint');
    this.cards = [];
    this.tmp = new THREE.Vector3();
    this.v2 = { x: 0, y: 0 };
  }

  show(v) { this.el.classList.toggle('on', v); }

  /** Construit les cartes pour un duel. opts.keys : tables de touches à afficher (ou null). */
  setup(fighters, portraits, opts = {}) {
    this.cardsEl.innerHTML = '';
    this.markersEl.innerHTML = '';
    this.cards = fighters.map((f, i) => {
      const side = i === 0 ? 'left' : 'right';
      const c = document.createElement('div');
      c.className = `pcard ${side}`;
      c.style.setProperty('--team', TEAM_COLORS[i]);
      c.style.setProperty('--accent', f.def.accent);
      const keys = opts.keys && opts.keys[i];
      const skills = SKILL_KEYS.map((k) => {
        const m = f.kit[k];
        const lbl = keys && keys[k] ? keyLabel(keys[k][0]) : '';
        return `<div class="sk sk-${k}" data-k="${k}" title="${m ? m.name : ''}">
          <div class="sk-ico">${m ? icon(m.icon) : ''}</div><div class="sk-cd"></div><div class="sk-num"></div>
          ${lbl ? `<span class="sk-key">${lbl}</span>` : ''}</div>`;
      }).join('');
      c.innerHTML = `
        <div class="pc-portrait">
          <svg class="pc-ring" viewBox="0 0 100 100"><circle class="ring-bg" cx="50" cy="50" r="45"/><circle class="ring-fg" cx="50" cy="50" r="45"/></svg>
          <div class="pc-face"><img alt="" src="${portraits[i] || ''}"/></div>
          <div class="pc-ultready">ULTIME</div>
        </div>
        <div class="pc-body">
          <div class="pc-name"><span class="pc-tag">${f.label}</span><span class="pc-char">${f.def.name}</span></div>
          <div class="pc-pct"><span class="pct-num">0</span><span class="pct-sign">%</span></div>
          <div class="pc-stocks"></div>
          <div class="pc-skills">${skills}</div>
        </div>
        <div class="pc-combo"></div>`;
      this.cardsEl.appendChild(c);
      const mk = document.createElement('div');
      mk.className = 'marker';
      mk.style.setProperty('--team', TEAM_COLORS[i]);
      mk.innerHTML = `<span>${f.label}</span><i></i>`;
      this.markersEl.appendChild(mk);
      return {
        f, el: c, mk, num: c.querySelector('.pct-num'), pctBox: c.querySelector('.pc-pct'),
        ring: c.querySelector('.ring-fg'), stocks: c.querySelector('.pc-stocks'), combo: c.querySelector('.pc-combo'),
        sk: Object.fromEntries(SKILL_KEYS.map((k) => [k, c.querySelector('.sk-' + k)])),
        shown: -1, stocksShown: -1, ultReady: false, comboShown: 0, comboT: 0, shake: 0,
      };
    });
  }

  /** Mise à jour par image (lecture seule de l'état). */
  update(dt, training) {
    for (const c of this.cards) {
      const f = c.f;
      // Le pourcentage affiché rattrape la valeur réelle avec un petit élan
      const target = Math.round(f.percent);
      if (c.shown !== target) {
        const up = target > c.shown;
        c.shown = target;
        c.num.textContent = target;
        c.pctBox.style.color = pctColor(target);
        if (up) { c.pctBox.classList.remove('pop'); void c.pctBox.offsetWidth; c.pctBox.classList.add('pop'); c.shake = 0.25; }
      }
      if (c.shake > 0) {
        c.shake -= dt;
        const s = c.shake * 14;
        c.pctBox.style.translate = `${(Math.random() - 0.5) * s}px ${(Math.random() - 0.5) * s}px`;
      } else c.pctBox.style.translate = '';
      // Vies
      const st = training ? -2 : f.stocks;
      if (c.stocksShown !== st) {
        c.stocksShown = st;
        c.stocks.innerHTML = training ? '<span class="infinite">Entraînement</span>' : Array.from({ length: Math.max(st, 0) }, () => '<i class="stock"></i>').join('');
      }
      // Jauge d'ultime autour du portrait
      const u = training && f.w.training.infiniteUlt ? 100 : f.ult;
      c.ring.style.strokeDashoffset = (283 * (1 - u / 100)).toFixed(1);
      const ready = u >= 100;
      if (ready !== c.ultReady) { c.ultReady = ready; c.el.classList.toggle('ult-ready', ready); }
      // Compétences
      for (const k of SKILL_KEYS) {
        const el = c.sk[k]; if (!el) continue;
        let frac = 0, secs = 0;
        if (k === 'ult') frac = 1 - u / 100;
        else if (f.cd[k] > 0 && !(training && f.w.training.noCooldown)) { frac = f.cd[k] / Math.max(1, f.cdMax[k]); secs = f.cd[k] / 60; }
        const on = frac > 0.001;
        el.style.setProperty('--cd', (frac * 360).toFixed(1) + 'deg');
        if (on !== el._on) { el._on = on; el.classList.toggle('cooling', on); if (!on && k !== 'basic') { el.classList.remove('ready-flash'); void el.offsetWidth; el.classList.add('ready-flash'); } }
        const txt = secs > 0.95 ? Math.ceil(secs) : secs > 0 ? secs.toFixed(1) : '';
        if (el._txt !== txt) { el._txt = txt; el.querySelector('.sk-num').textContent = txt; }
        const active = f.move && f.move.id === k;
        if (active !== el._act) { el._act = active; el.classList.toggle('active', !!active); }
      }
      // Compteur de combo (affiché côté attaquant)
      const o = f.opp;
      const hits = o ? o.combo.hits : 0;
      if (hits >= 2 && hits !== c.comboShown) {
        c.comboShown = hits; c.comboT = 1.2;
        c.combo.innerHTML = `<b>${hits}</b><span>coups</span>`;
        c.combo.classList.remove('on'); void c.combo.offsetWidth; c.combo.classList.add('on');
      }
      if (c.comboT > 0) { c.comboT -= dt; if (c.comboT <= 0) { c.combo.classList.remove('on'); c.comboShown = 0; } }
      // Marqueur au-dessus du combattant
      if (f.visible && f.state !== 'ko') {
        const p = f.rig.root.position;
        this.tmp.set(p.x, p.y + f.stats.height * 1.5 + 0.35, p.z);
        this.stage.project(this.tmp, this.v2);
        c.mk.style.transform = `translate(${this.v2.x.toFixed(1)}px, ${this.v2.y.toFixed(1)}px)`;
        c.mk.style.opacity = '1';
      } else c.mk.style.opacity = '0';
    }
  }

  /** Petit nombre qui s'envole au-dessus de la cible touchée. */
  damagePop(f, dmg, strong) {
    if (dmg < 1) return;
    const p = f.rig.root.position;
    this.tmp.set(p.x, p.y + f.stats.height * 1.1, p.z);
    this.stage.project(this.tmp, this.v2);
    const el = document.createElement('div');
    el.className = 'dmg' + (strong ? ' strong' : '');
    el.textContent = '+' + Math.round(dmg) + '%';
    el.style.left = this.v2.x + (Math.random() - 0.5) * 30 + 'px';
    el.style.top = this.v2.y + 'px';
    this.popsEl.appendChild(el);
    setTimeout(() => el.remove(), 900);
  }

  /** Annonce centrale (compte à rebours, K.O., etc.). */
  announce(text, cls = '', dur = 1.1) {
    const el = document.createElement('div');
    el.className = 'ann ' + cls;
    el.innerHTML = text;
    el.style.animationDuration = dur + 's';
    this.announceEl.appendChild(el);
    setTimeout(() => el.remove(), dur * 1000 + 50);
  }

  flash(color = '#fff', a = 0.3) {
    const el = this.flashEl;
    el.style.background = color;
    el.style.transition = 'none';
    el.style.opacity = String(clamp(a, 0, 0.8));
    void el.offsetWidth;
    el.style.transition = 'opacity 0.35s ease-out';
    el.style.opacity = '0';
  }

  /** Assombrit légèrement les bords pendant les ralentis et ultimes. */
  vignette(v) { this.vigEl.style.opacity = String(v); }

  hint(html) { this.hintEl.innerHTML = html || ''; this.hintEl.classList.toggle('on', !!html); }

  /** Animation de perte de vie sur la carte. */
  koCard(f) {
    const c = this.cards.find((x) => x.f === f); if (!c) return;
    c.el.classList.remove('ko'); void c.el.offsetWidth; c.el.classList.add('ko');
  }
}

export { KEYMAPS, SKILL_KEYS };
