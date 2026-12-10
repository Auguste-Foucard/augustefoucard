// Panneau d'équilibrage en direct : paramètres globaux, statistiques et compétences de chaque personnage.
// Chaque modification s'applique immédiatement au combat en cours et est sauvegardée localement.
import { tuning } from './tuning.js';
import { GLOBAL_DEFAULTS } from './config.js';
import { icon, UI } from './icons.js';

const LABELS = {
  // global
  gravity: 'Gravité', groundFriction: 'Friction au sol', iceFriction: 'Friction sur glace', airDrag: 'Freinage aérien',
  kbScale: 'Éjection globale ×', hitstunScale: 'Étourdissement ×', hitstopScale: 'Gel à l’impact ×', shakeScale: 'Tremblement ×',
  comboDecay: 'Atténuation en combo', comboBreakHits: 'Coups max. par combo', comboBreakTime: 'Durée max. d’un combo (s)', breakInvuln: 'Invulnérabilité après libération (s)',
  staleFactor: 'Usure des coups répétés', statusDR: 'Résistance aux effets répétés', respawnInvuln: 'Invulnérabilité au retour (s)', stocks: 'Vies',
  ultChargeDeal: 'Ultime : charge en frappant', ultChargeTake: 'Ultime : charge en encaissant', ultChargeIdle: 'Ultime : charge passive /s',
  timeScale: 'Vitesse du jeu', airDashPop: 'Impulsion du dash aérien', fallKillY: 'Altitude de K.O.',
  // stats
  speed: 'Vitesse', accel: 'Accélération', weight: 'Poids', radius: 'Rayon de collision', height: 'Taille', stride: 'Foulée', turn: 'Rotation',
  // compétences
  damage: 'Dégâts (%)', kbBase: 'Éjection de base', kbGrowth: 'Éjection selon %', angle: 'Angle d’éjection (°)', range: 'Portée', arc: 'Arc (°)',
  startup: 'Anticipation (images)', active: 'Fenêtre active (images)', recovery: 'Récupération (images)', cooldown: 'Recharge (s)', hitstop: 'Gel à l’impact (images)',
  duration: 'Durée (s)', distance: 'Distance', slow: 'Ralentissement', slowDuration: 'Durée du ralentissement (s)', selfPush: 'Recul',
  maxCharge: 'Charge max. (images)', chargeDamage: 'Dégâts max. chargés', chargeKb: 'Éjection max. chargée', iframes: 'Invulnérabilité (images)',
  enemyAccel: 'Adhérence ennemie sur glace', iceSpeedBonus: 'Bonus de vitesse sur glace', iceGrip: 'Adhérence sur glace',
};

function stepFor(v) {
  if (Number.isInteger(v) && Math.abs(v) >= 3) return 1;
  if (Math.abs(v) >= 10) return 0.5;
  return 0.01;
}
function rangeFor(k, v) {
  if (k === 'fallKillY') return [-12, -2];
  if (k === 'angle') return [0, 90];
  if (k === 'arc') return [10, 360];
  if (/Scale$|^timeScale$/.test(k)) return [0, 3];
  if (v <= 1 && v >= 0 && !Number.isInteger(v)) return [0, 1.5];
  const m = Math.max(1, Math.abs(v)) * 3;
  return [v < 0 ? -m : 0, Math.ceil(m)];
}

export class DebugPanel {
  constructor(root, defs, { onChange } = {}) {
    this.defs = defs;
    this.onChange = onChange;
    this.el = document.createElement('aside');
    this.el.className = 'debug';
    this.el.innerHTML = `
      <header><div class="dbg-title">${UI.sliders}<span>Équilibrage</span></div>
        <button class="dbg-x" aria-label="Fermer">${UI.close}</button></header>
      <nav class="dbg-tabs"></nav>
      <div class="dbg-body"></div>
      <footer>
        <button class="btn small ghost dbg-reset-tab">Réinitialiser l’onglet</button>
        <button class="btn small ghost dbg-reset">Tout réinitialiser</button>
        <button class="btn small ghost dbg-export">Exporter</button>
        <button class="btn small ghost dbg-import">Importer</button>
      </footer>
      <div class="dbg-io"><textarea spellcheck="false"></textarea><div class="dbg-io-row"><button class="btn small dbg-apply">Appliquer</button><button class="btn small ghost dbg-io-close">Fermer</button></div></div>`;
    root.appendChild(this.el);
    this.tab = 'global';
    this.tabs = [{ id: 'global', label: 'Global' }, ...defs.map((d) => ({ id: d.id, label: d.name, accent: d.accent }))];
    this.el.querySelector('.dbg-x').onclick = () => this.toggle(false);
    this.el.querySelector('.dbg-reset').onclick = () => { tuning.reset(); this.render(); this.changed(); };
    this.el.querySelector('.dbg-reset-tab').onclick = () => {
      if (this.tab === 'global') { Object.assign(tuning.global, GLOBAL_DEFAULTS); tuning.save(); } else tuning.reset(this.tab);
      this.render(); this.changed();
    };
    const io = this.el.querySelector('.dbg-io'), ta = io.querySelector('textarea');
    this.el.querySelector('.dbg-export').onclick = () => {
      ta.value = tuning.exportJSON(); io.classList.add('on'); ta.select();
      try { navigator.clipboard && navigator.clipboard.writeText(ta.value); } catch {}
    };
    this.el.querySelector('.dbg-import').onclick = () => { ta.value = ''; io.classList.add('on'); ta.focus(); };
    this.el.querySelector('.dbg-io-close').onclick = () => io.classList.remove('on');
    this.el.querySelector('.dbg-apply').onclick = () => {
      try { tuning.importJSON(ta.value || '{}'); io.classList.remove('on'); this.render(); this.changed(); }
      catch (e) { ta.classList.add('err'); setTimeout(() => ta.classList.remove('err'), 800); }
    };
    // Les touches tapées dans le panneau ne pilotent pas les personnages
    this.el.addEventListener('keydown', (e) => e.stopPropagation());
    this.render();
  }

  get open() { return this.el.classList.contains('on'); }
  toggle(v = !this.open) { this.el.classList.toggle('on', v); if (v) this.render(); }

  changed() {
    clearTimeout(this._t);
    this._t = setTimeout(() => tuning.save(), 250);
    this.onChange && this.onChange();
  }

  render() {
    const nav = this.el.querySelector('.dbg-tabs');
    nav.innerHTML = this.tabs.map((t) => `<button class="${t.id === this.tab ? 'on' : ''}" data-t="${t.id}" style="${t.accent ? `--accent:${t.accent}` : ''}">${t.label}</button>`).join('');
    nav.querySelectorAll('button').forEach((b) => { b.onclick = () => { this.tab = b.dataset.t; this.render(); }; });
    const body = this.el.querySelector('.dbg-body');
    body.innerHTML = '';
    if (this.tab === 'global') {
      body.appendChild(this.section('Règles et ressenti', null, tuning.global, GLOBAL_DEFAULTS));
    } else {
      const def = this.defs.find((d) => d.id === this.tab);
      const d0 = tuning.defaults[def.id];
      body.appendChild(this.section('Statistiques', null, def.stats, d0.stats, ['height']));
      for (const k of ['passive', 'basic', 's1', 's2', 's3', 'dash', 'ult']) {
        const m = def.kit[k]; if (!m || !m.params || !Object.keys(m.params).length) continue;
        body.appendChild(this.section(m.name, m.icon, m.params, d0.kit[k], [], { passive: 'Passif', basic: 'Attaque de base', s1: 'Compétence 1', s2: 'Compétence 2', s3: 'Compétence 3', dash: 'Dash', ult: 'Ultime' }[k]));
      }
    }
  }

  section(title, ic, obj, defaults, skip = [], sub = '') {
    const s = document.createElement('section');
    s.innerHTML = `<h4>${ic ? `<span class="dbg-ico">${icon(ic)}</span>` : ''}<span>${title}</span>${sub ? `<em>${sub}</em>` : ''}</h4>`;
    for (const k in obj) {
      const v = obj[k];
      if (typeof v !== 'number' || skip.includes(k)) continue;
      const [lo, hi] = rangeFor(k, defaults && defaults[k] != null ? defaults[k] : v);
      const step = stepFor(defaults && defaults[k] != null ? defaults[k] : v);
      const row = document.createElement('label');
      row.className = 'dbg-row';
      row.innerHTML = `<span class="dbg-k" title="${k}">${LABELS[k] || k}</span>
        <input type="range" min="${lo}" max="${hi}" step="${step}" value="${v}">
        <input type="number" step="${step}" value="${v}">`;
      const [r, n] = row.querySelectorAll('input');
      const mark = () => row.classList.toggle('mod', defaults && defaults[k] !== obj[k]);
      const set = (x) => {
        if (!isFinite(x)) return;
        obj[k] = x; r.value = x; n.value = x; mark(); this.changed();
      };
      r.oninput = () => set(parseFloat(r.value));
      n.onchange = () => set(parseFloat(n.value));
      row.ondblclick = (e) => { if (e.target.tagName !== 'INPUT' && defaults) set(defaults[k]); };
      mark();
      s.appendChild(row);
    }
    return s;
  }
}
