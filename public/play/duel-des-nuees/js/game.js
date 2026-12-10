// Chef d'orchestre : boucle à pas fixe, écrans (titre, sélection, combat, pause, résultats), entraînement,
// réglages et branchement des systèmes (rendu, monde, IA, interface, audio).
import * as THREE from './three.js';
import { DT, TEAM_COLORS } from './config.js';
import { tuning } from './tuning.js';
import { sharedUniforms } from './materials.js';
import { Stage } from './stage.js';
import { Arena, AMBIENCES } from './arena.js';
import { VFX } from './vfx.js';
import { World } from './world.js';
import { Audio } from './audio.js';
import { Fighter } from './fighter.js';
import { PlayerInput, TouchControls, KEYMAPS, keyLabel, endFrame, onKey } from './input.js';
import { CPU, Dummy, DIFFICULTY } from './ai.js';
import { HUD } from './hud.js';
import { Showcase } from './showcase.js';
import { DebugPanel } from './debug.js';
import { icon, UI } from './icons.js';
import { save } from './save.js';
import { rand, clamp, lerp, damp } from './util.js';
import queen from './characters/queen.js';
import berserker from './characters/berserker.js';
import mushroom from './characters/mushroom.js';

export const ROSTER = [queen, berserker, mushroom];
ROSTER.forEach((d) => tuning.register(d));

const SLOT_NAMES = { passive: 'Passif', basic: 'Attaque de base', s1: 'Compétence 1', s2: 'Compétence 2', s3: 'Compétence 3', dash: 'Dash', ult: 'Ultime' };
const SKILL_ORDER = ['passive', 'basic', 's1', 's2', 's3', 'dash', 'ult'];
const MODES = {
  cpu: { label: 'Combat', sub: 'contre l’ordinateur', p2: 'Ordinateur' },
  versus: { label: 'Duel local', sub: 'deux joueurs, un clavier ou des manettes', p2: 'Joueur 2' },
  training: { label: 'Entraînement', sub: 'mannequin, recharges libres, données de frappe', p2: 'Mannequin' },
};
const QUALITY = { auto: 'Auto', haute: 'Haute', equilibree: 'Équilibrée', perf: 'Performance' };

const $ = (sel, root = document) => root.querySelector(sel);
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const none = () => ({ mx: 0, mz: 0, sx: 0, sy: 0, pressed: {}, held: {} });

/* Libellés des touches du joueur 1 / 2 pour l'affichage */
function keysFor(map) { return Object.fromEntries(['basic', 's1', 's2', 's3', 'dash', 'ult'].map((k) => [k, map[k]])); }

export class Game {
  constructor() {
    this.ui = $('#ui');
    this.stage = new Stage($('#scene'));
    this.arena = new Arena(this.stage.scene);
    this.vfx = new VFX(this.stage.scene, this.stage.cam);
    this.audio = new Audio();
    this.hud = new HUD(this.ui, this.stage);
    this.world = new World({ scene: this.stage.scene, vfx: this.vfx, audio: this.audio, camera: this.stage, hud: this.hud });
    this.touch = new TouchControls(this.ui, {});
    this.p1 = new PlayerInput({ keys: [KEYMAPS.p1, KEYMAPS.p1solo], pad: 0, touch: this.touch });
    this.p2 = new PlayerInput({ keys: [KEYMAPS.p2], pad: 1 });
    this.screen = 'boot';
    this.paused = false;
    this.acc = 0;
    this.t = 0;
    this.portraits = {};
    this.sel = { mode: 'cpu', p: [{ def: queen, skin: save.skinOf(queen) }, { def: berserker, skin: berserker.skins[0].id }], focus: 0, level: 'normal' };
    this.match = null;
    this.perf = { acc: 0, n: 0, level: 1, cool: 0 };
    this.debug = new DebugPanel(this.ui, ROSTER, {});
    this.buildScreens();
    this.applySettings();
    this.bindWorld();
    this.bindKeys();
    this.last = performance.now();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
    // Le son se (ré)active au moindre geste, même si l'on est arrivé directement en combat
    const wake = () => {
      this.audio.unlock();
      if (this.audio.ctx && !this.audio.music && this.screen !== 'boot') this.audio.startMusic(this.screen === 'fight' ? 'fight' : 'menu');
    };
    window.addEventListener('pointerdown', wake, { passive: true });
    window.addEventListener('keydown', wake, { passive: true });
    // Raccourci de test : ?duel=queen,mushroom&mode=training|cpu|versus&level=facile|normal|difficile
    const q = new URLSearchParams(location.search);
    if (q.get('duel')) {
      const [a, b] = q.get('duel').split(',').map((id) => ROSTER.find((d) => d.id === id) || ROSTER[0]);
      this.sel = { mode: MODES[q.get('mode')] ? q.get('mode') : 'training', p: [{ def: a, skin: save.skinOf(a) }, { def: b, skin: b === a ? b.skins[1].id : b.skins[0].id }], focus: 0, level: DIFFICULTY[q.get('level')] ? q.get('level') : 'normal' };
      this.screens.boot.classList.remove('on');
      this.startMatch();
    }
  }

  /* ============ Réglages ============ */
  applySettings() {
    const s = save.settings;
    this.audio.setVolumes(s.sfx, s.music);
    this.stage.shakeMul = s.shake;
    PlayerInput.noRumble = !s.vibration;
    const q = { haute: 1, equilibree: 0.75, perf: 0.5 }[s.quality];
    if (q) this.stage.setQuality(q);
    else if (this.stage.quality !== this.perf.level) this.stage.setQuality(this.perf.level);
    this.arena.setAmbience(s.ambience || 'aube', this.stage);
    this.ui.classList.toggle('hide-hints', !s.hints);
  }
  touchWanted() {
    const s = save.settings.touch;
    return s === 'on' || (s === 'auto' && matchMedia('(pointer: coarse)').matches);
  }

  /* ============ Événements du monde → interface, vibrations ============ */
  bindWorld() {
    const w = this.world;
    w.on('hit', (e) => {
      if (!this.match) return;
      this.hud.damagePop(e.t, e.dmg, e.strength > 0.6);
      if (this.match.mode === 'training') this.frameData(e);
    });
    w.on('flash', (c, a) => this.hud.flash(c, a));
    w.on('ko', (f, killer) => {
      if (!this.match) return;
      this.hud.koCard(f);
      if (this.match.mode === 'training') return;
      if (f.stocks > 0) this.hud.announce(f.stocks === 1 ? 'K.O. !<small>Dernière vie</small>' : 'K.O. !', 'ko', 1.2);
      else this.hud.announce('K.O. !', 'ko big', 1.6);
    });
    w.on('fall', (f, decisive) => { if (decisive) this.hud.vignette(0.65); });
    w.on('break', () => this.hud.announce('Libéré !', 'small', 0.9));
    w.on('move', (f, m) => {
      if (m.id === 'ult' && this.match) {
        this.hud.announce(`<span class="ult-name" style="--accent:${f.def.accent}">${m.def.name}</span>`, 'ult', 1.3);
        this.hud.vignette(0.45); setTimeout(() => this.hud.vignette(0), 900);
      }
    });
    w.on('matchEnd', (winner, loser) => this.onMatchEnd(winner, loser));
  }

  bindKeys() {
    onKey((e) => {
      if (e.code === 'F1' || e.code === 'Backquote') { e.preventDefault(); this.debug.toggle(); this.audio.play('uiClick'); return; }
      if (this.screen === 'boot') { this.enter(); return; }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (this.modal) { this.closeModal(); return; }
        if (this.screen === 'fight') { this.setPaused(!this.paused); return; }
        if (this.screen === 'select') { this.go('title'); this.audio.play('uiBack'); return; }
      }
      if (this.screen === 'fight' && this.match && this.match.mode === 'training' && e.code === 'KeyR' && !this.paused) this.resetTraining();
      if (this.screen !== 'fight' || this.paused) this.menuKey(e);
    });
    // Premier geste : déverrouille l'audio et entre dans le jeu
    const first = () => { if (this.screen === 'boot') this.enter(); };
    window.addEventListener('pointerdown', first);
    window.addEventListener('gamepadconnected', () => this.toast('Manette détectée'));
  }

  /* Navigation clavier/manette dans les menus : flèches pour se déplacer, Entrée pour valider */
  menuKey(e) {
    const scr = this.modal || (this.paused ? this.pauseEl : this.screens[this.screen]);
    if (!scr) return;
    const items = [...scr.querySelectorAll('[data-nav]')].filter((x) => x.offsetParent !== null && !x.disabled);
    if (!items.length) return;
    let i = items.indexOf(document.activeElement);
    const nextKeys = ['ArrowDown', 'ArrowRight', 'KeyS', 'KeyD', 'Tab'];
    const prevKeys = ['ArrowUp', 'ArrowLeft', 'KeyW', 'KeyA'];
    if (nextKeys.includes(e.code) && !(e.code === 'Tab' && e.shiftKey)) { e.preventDefault(); items[(i + 1 + items.length) % items.length].focus(); this.audio.play('uiHover'); }
    else if (prevKeys.includes(e.code) || (e.code === 'Tab' && e.shiftKey)) { e.preventDefault(); items[(i - 1 + items.length * 2) % items.length].focus(); this.audio.play('uiHover'); }
    else if ((e.code === 'Enter' || e.code === 'KeyJ') && i >= 0) { e.preventDefault(); items[i].click(); }
  }

  enter() {
    this.audio.unlock();
    this.applySettings();
    this.go('title');
  }

  /* ============ Écrans ============ */
  buildScreens() {
    const ui = this.ui;
    this.screens = {};
    // --- Écran d'accueil (chargement / geste audio)
    this.screens.boot = h(`<section class="screen boot on">
      <div class="logo big"><span class="logo-top">Duel des</span><span class="logo-main">Nuées</span></div>
      <p class="boot-hint">Touchez l’écran ou appuyez sur une touche</p>
      <p class="boot-sub">Duel de plateforme en 3D · Repoussez l’adversaire hors de l’île</p></section>`);
    // --- Titre
    this.screens.title = h(`<section class="screen title">
      <div class="title-left">
        <div class="logo"><span class="logo-top">Duel des</span><span class="logo-main">Nuées</span></div>
        <p class="tagline">Trois champions, une île suspendue. Plus vous encaissez, plus vous volez loin.</p>
        <nav class="menu">
          <button class="mbtn primary" data-nav data-go="cpu">${UI.sword}<span><b>Combat</b><em>contre l’ordinateur</em></span></button>
          <button class="mbtn" data-nav data-go="versus">${UI.users}<span><b>Duel local</b><em>deux joueurs</em></span></button>
          <button class="mbtn" data-nav data-go="training">${UI.target}<span><b>Entraînement</b><em>mannequin et équilibrage</em></span></button>
          <div class="menu-row">
            <button class="rbtn" data-nav data-go="howto">${UI.keyboard}<span>Comment jouer</span></button>
            <button class="rbtn" data-nav data-go="settings">${UI.gear}<span>Réglages</span></button>
          </div>
        </nav>
        <a class="backlink" href="/" data-nav>${UI.back}<span>Retour au site</span></a>
      </div>
      <div class="title-roster"></div>
    </section>`);
    // --- Sélection des personnages
    this.screens.select = h(`<section class="screen select">
      <header class="sel-top">
        <button class="ibtn back" data-nav aria-label="Retour">${UI.back}</button>
        <div class="sel-title"><h2>Choisissez vos champions</h2><p class="sel-mode"></p></div>
        <div class="sel-amb"></div>
      </header>
      <div class="sel-main">
        <div class="side side-0"></div>
        <div class="stagebox"><canvas class="showcase"></canvas><div class="drag-hint">${UI.rotate}<span>Glissez pour faire tourner</span></div></div>
        <div class="side side-1"></div>
      </div>
      <div class="sel-bottom">
        <div class="skills"></div>
        <div class="skill-info"></div>
        <button class="fight-btn" data-nav><span>Combattre</span>${UI.play}</button>
      </div>
    </section>`);
    // --- Combat (le HUD est géré par hud.js) + panneau d'entraînement
    this.screens.fight = h(`<section class="screen fight">
      <button class="ibtn pause-btn" aria-label="Pause">${UI.pause}</button>
      <div class="train">
        <div class="train-head">${UI.target}<b>Entraînement</b><button class="ibtn tiny train-fold" aria-label="Replier">${UI.back}</button></div>
        <div class="train-body">
          <label class="tg"><input type="checkbox" data-t="noCooldown"><span></span>Recharges instantanées</label>
          <label class="tg"><input type="checkbox" data-t="infiniteUlt"><span></span>Ultime infini</label>
          <label class="tg"><input type="checkbox" data-t="showHitboxes"><span></span>Afficher les zones de frappe</label>
          <div class="train-sub">Mannequin</div>
          <div class="pills dummy-mode">
            <button data-d="idle">Immobile</button><button data-d="move">Se déplace</button><button data-d="dodge">Esquive</button><button data-d="cpu">Combat</button>
          </div>
          <div class="train-pct"><span>Pourcentage</span><input type="range" min="0" max="250" step="5" value="0"><b>0 %</b></div>
          <label class="tg"><input type="checkbox" data-t="lockPercent"><span></span>Bloquer le pourcentage</label>
          <div class="fdata"><div class="fd-title">Dernier coup</div><div class="fd-body">Touchez le mannequin pour voir les données.</div></div>
          <div class="train-actions"><button class="btn small" data-a="reset">Replacer <kbd>R</kbd></button><button class="btn small ghost" data-a="debug">Équilibrage <kbd>F1</kbd></button></div>
        </div>
      </div>
    </section>`);
    // --- Résultats
    this.screens.results = h(`<section class="screen results"></section>`);
    for (const k in this.screens) ui.appendChild(this.screens[k]);
    // --- Pause
    this.pauseEl = h(`<section class="overlay pause">
      <div class="panel">
        <h2>Pause</h2>
        <button class="mbtn primary" data-nav data-p="resume">${UI.play}<span><b>Reprendre</b></span></button>
        <button class="mbtn" data-nav data-p="restart">${UI.restart}<span><b>Recommencer</b></span></button>
        <button class="mbtn" data-nav data-p="select">${UI.users}<span><b>Changer de champions</b></span></button>
        <div class="menu-row">
          <button class="rbtn" data-nav data-p="howto">${UI.keyboard}<span>Commandes</span></button>
          <button class="rbtn" data-nav data-p="settings">${UI.gear}<span>Réglages</span></button>
          <button class="rbtn" data-nav data-p="debug">${UI.sliders}<span>Équilibrage</span></button>
        </div>
        <button class="mbtn ghost" data-nav data-p="quit">${UI.home}<span><b>Menu principal</b></span></button>
      </div></section>`);
    ui.appendChild(this.pauseEl);
    this.toastEl = h('<div class="toast"></div>');
    ui.appendChild(this.toastEl);

    // Liaisons
    this.screens.title.querySelectorAll('[data-go]').forEach((b) => {
      b.addEventListener('click', () => {
        const g = b.dataset.go;
        this.audio.play('uiClick');
        if (g === 'howto') return this.openHowTo();
        if (g === 'settings') return this.openSettings();
        this.sel.mode = g;
        this.go('select');
      });
    });
    this.screens.select.querySelector('.back').addEventListener('click', () => { this.audio.play('uiBack'); this.go('title'); });
    this.screens.select.querySelector('.fight-btn').addEventListener('click', () => { this.audio.play('uiSelect'); this.startMatch(); });
    this.pauseEl.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => {
      const a = b.dataset.p;
      this.audio.play(a === 'quit' ? 'uiBack' : 'uiClick');
      if (a === 'resume') this.setPaused(false);
      if (a === 'restart') { this.setPaused(false); this.startMatch(this.match.cfg); }
      if (a === 'select') { this.setPaused(false); this.go('select'); }
      if (a === 'quit') { this.setPaused(false); this.go('title'); }
      if (a === 'howto') this.openHowTo();
      if (a === 'settings') this.openSettings();
      if (a === 'debug') this.debug.toggle(true);
    }));
    const fight = this.screens.fight;
    fight.querySelector('.pause-btn').addEventListener('click', () => { this.audio.play('uiClick'); this.setPaused(true); });
    this.bindTraining(fight.querySelector('.train'));
    // Sons d'interface au survol
    ui.addEventListener('pointerover', (e) => {
      const b = e.target.closest('button, .ccard, .skin');
      if (b && b !== this._hovered) { this._hovered = b; this.audio.play('uiHover'); }
    });
  }

  go(name) {
    const prev = this.screen;
    this.screen = name;
    for (const k in this.screens) this.screens[k].classList.toggle('on', k === name);
    this.hud.show(name === 'fight');
    this.touch.show(name === 'fight' && this.touchWanted());
    this.hud.vignette(0);
    if (name === 'title') this.enterTitle(prev);
    if (name === 'select') this.enterSelect();
    if (name !== 'fight' && name !== 'results') this.match = null;
    const first = this.screens[name] && this.screens[name].querySelector('[data-nav]');
    if (first && !matchMedia('(pointer: coarse)').matches) setTimeout(() => first.focus({ preventScroll: true }), 50);
  }

  toast(msg) {
    this.toastEl.textContent = msg;
    this.toastEl.classList.remove('on'); void this.toastEl.offsetWidth; this.toastEl.classList.add('on');
  }

  /* ============ Écran titre : les trois champions vivent sur l'île ============ */
  enterTitle() {
    this.audio.startMusic('menu');
    this.world.clear();
    this.world.match = { running: false, mode: 'menu', over: false };
    this.world.slowmo = 0;
    this.stage.mode = 'menu';
    const spots = [[-2.1, 0.35, 0.35], [0, -0.35, -0.15], [2.1, 0.35, -0.5]];
    this.title = ROSTER.map((def, i) => {
      const f = new Fighter(this.world, def, { slot: i, skin: save.skinOf(def) });
      f.opp = null;
      f.place(spots[i][0], spots[i][1], spots[i][2]);
      this.world.fighters.push(f);
      f.setState('intro'); f.animT = rand(0, 3);
      return { f, home: { x: spots[i][0], z: spots[i][1], yaw: spots[i][2] }, demo: null, walk: 0, next: 2 + i * 2.2 };
    });
    // Rangée de cartes « champions » sous le titre (portraits 3D)
    const roster = this.screens.title.querySelector('.title-roster');
    roster.innerHTML = ROSTER.map((d) => `<div class="tchip" style="--accent:${d.accent}"><img alt="" src="${this.portrait(d, save.skinOf(d))}"><span><b>${d.name}</b><em>${d.title}</em></span></div>`).join('');
  }

  titleInputs() {
    const out = [];
    for (const s of this.title || []) {
      const f = s.f, o = none();
      if (f.state === 'intro' && f.stateT > 90) f.setState('idle');
      s.next -= DT;
      if (s.demo) {
        s.demo.t++;
        if (s.demo.t === 2) { o.pressed[s.demo.k] = true; o.held[s.demo.k] = true; }
        else if (s.demo.k === 's3' && f.def.id === 'queen' && s.demo.t < 40) o.held.s3 = true;
        if (s.demo.t > 10 && (f.state === 'idle' || f.state === 'move')) { s.demo = null; s.walk = 1; }
      } else if (s.walk) {
        const dx = s.home.x - f.pos.x, dz = s.home.z - f.pos.z, l = Math.hypot(dx, dz);
        if (l > 0.15 && s.walk < 200) { s.walk++; o.mx = dx / l * Math.min(1, l + 0.3); o.mz = dz / l * Math.min(1, l + 0.3); }
        else { s.walk = 0; }
      } else if (s.next <= 0 && (f.state === 'idle' || f.state === 'intro')) {
        // Petite démonstration de pouvoir de temps en temps
        const pool = { queen: ['basic', 's2', 's3'], berserker: ['basic', 's1', 'basic'], mushroom: ['basic', 's2', 's1'] }[f.def.id];
        const k = pool[Math.floor(Math.random() * pool.length)];
        f.setState('idle');
        f.yaw = f.visYaw = s.home.yaw + rand(-0.4, 0.4);
        s.demo = { k, t: 0 };
        s.next = rand(4.5, 8);
      } else if (!s.walk && f.state === 'idle') {
        f.turnTo(s.home.yaw, 3);
      }
      out.push(o);
    }
    return out;
  }

  /* ============ Sélection ============ */
  enterSelect() {
    this.audio.startMusic('menu');
    const scr = this.screens.select;
    if (!this.showcase) this.showcase = new Showcase(scr.querySelector('.showcase'), this.audio);
    const m = MODES[this.sel.mode];
    scr.querySelector('.sel-mode').textContent = `${m.label} · ${m.sub}`;
    scr.dataset.mode = this.sel.mode;
    // Le décor du titre reste en fond, sans les personnages
    this.world.clear(); this.title = null;
    this.renderSides();
    this.renderAmbience();
    this.showcase.set(0, this.sel.p[0].def, this.sel.p[0].skin);
    this.showcase.set(1, this.sel.p[1].def, this.sel.p[1].skin);
    this.renderSkills();
  }

  renderAmbience() {
    const box = this.screens.select.querySelector('.sel-amb');
    const cur = save.settings.ambience || 'aube';
    box.innerHTML = `<span class="amb-label">Ambiance</span><div class="pills">${Object.entries(AMBIENCES).map(([k, a]) => `<button data-nav data-amb="${k}" class="${k === cur ? 'on' : ''}" title="${a.desc}">${a.label}</button>`).join('')}</div>`;
    box.querySelectorAll('[data-amb]').forEach((b) => b.addEventListener('click', () => {
      save.set('ambience', b.dataset.amb); this.applySettings(); this.renderAmbience(); this.audio.play('uiClick');
    }));
  }

  renderSides() {
    const scr = this.screens.select;
    for (const side of [0, 1]) {
      const box = scr.querySelector('.side-' + side);
      const sel = this.sel.p[side];
      const def = sel.def;
      const who = side === 0 ? 'Joueur 1' : MODES[this.sel.mode].p2;
      const level = this.sel.mode === 'cpu' && side === 1
        ? `<div class="levels"><span>Niveau</span><div class="pills">${Object.entries(DIFFICULTY).map(([k, d]) => `<button data-nav data-lv="${k}" class="${k === this.sel.level ? 'on' : ''}">${d.label}</button>`).join('')}</div></div>` : '';
      box.style.setProperty('--team', TEAM_COLORS[side]);
      box.style.setProperty('--accent', def.accent);
      box.classList.toggle('focus', this.sel.focus === side);
      box.innerHTML = `
        <div class="who"><i></i>${who}</div>
        <div class="cards">${ROSTER.map((d) => `<button class="ccard ${d === def ? 'on' : ''}" data-nav data-c="${d.id}" style="--accent:${d.accent}">
            <img alt="" src="${this.portrait(d, d === def ? sel.skin : save.skinOf(d))}"><span>${d.name}</span></button>`).join('')}</div>
        <div class="cinfo">
          <h3>${def.name}</h3><p class="ctitle">${def.title}</p>
          <div class="chips"><span class="chip">${def.role}</span><span class="chip diff">Difficulté ${'<i class="dot on"></i>'.repeat(def.difficulty)}${'<i class="dot"></i>'.repeat(3 - def.difficulty)}</span></div>
          <p class="ctag">${def.tagline}</p>
        </div>
        <div class="skins">${def.skins.map((s) => {
          const ok = side === 1 || save.isUnlocked(def, s.id);
          const need = s.unlock - save.wins(def.id);
          return `<button class="skin ${s.id === sel.skin ? 'on' : ''} ${ok ? '' : 'locked'}" data-nav data-s="${s.id}" title="${ok ? s.name : `${s.name} · encore ${need} victoire${need > 1 ? 's' : ''}`}">
            <img alt="" src="${this.portrait(def, s.id)}">${ok ? '' : `<span class="lock">${UI.lock}</span>`}</button>`;
        }).join('')}<span class="skin-name">${def.skins.find((s) => s.id === sel.skin).name}</span></div>
        ${level}`;
      box.addEventListener('pointerenter', () => { if (this.sel.focus !== side) { this.sel.focus = side; this.renderSkills(); scr.querySelectorAll('.side').forEach((x, i) => x.classList.toggle('focus', i === side)); } }, { once: true });
      box.querySelectorAll('[data-c]').forEach((b) => b.addEventListener('click', () => {
        const d = ROSTER.find((x) => x.id === b.dataset.c);
        sel.def = d;
        sel.skin = side === 0 ? save.skinOf(d) : this.autoSkin(d);
        this.sel.focus = side;
        this.audio.play('uiSelect');
        this.showcase.set(side, d, sel.skin);
        this.renderSides(); this.renderSkills();
      }));
      box.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => {
        if (b.classList.contains('locked')) { this.audio.play('uiBack'); this.toast('Gagnez des combats avec ce champion pour débloquer ce style.'); return; }
        sel.skin = b.dataset.s;
        if (side === 0) save.setSkin(def, sel.skin);
        this.audio.play('unlock', { gain: 0.5 });
        this.showcase.set(side, def, sel.skin);
        this.renderSides();
      }));
      box.querySelectorAll('[data-lv]').forEach((b) => b.addEventListener('click', () => { this.sel.level = b.dataset.lv; this.audio.play('uiClick'); this.renderSides(); }));
    }
  }

  /** Skin du second joueur : un style différent en cas de duel miroir (purement cosmétique). */
  autoSkin(def) {
    const p1 = this.sel.p[0];
    if (p1.def === def) return def.skins.find((s) => s.id !== p1.skin).id;
    return def.skins[0].id;
  }

  renderSkills() {
    const scr = this.screens.select;
    const side = this.sel.focus;
    const def = this.sel.p[side].def;
    const box = scr.querySelector('.skills');
    box.style.setProperty('--accent', def.accent);
    const km = side === 0 ? KEYMAPS.p1 : KEYMAPS.p2;
    box.innerHTML = `<div class="skills-who">Pouvoirs de <b>${def.name}</b></div><div class="skill-row">${SKILL_ORDER.map((k) => {
      const m = def.kit[k];
      const key = k === 'passive' ? '' : keyLabel(km[k][0]);
      return `<button class="stile ${k}" data-k="${k}" data-nav><span class="st-ico">${icon(m.icon)}</span><span class="st-name">${m.name}</span>${key ? `<kbd>${key}</kbd>` : ''}</button>`;
    }).join('')}</div>`;
    const info = scr.querySelector('.skill-info');
    const show = (k) => {
      const m = def.kit[k], p = m.params || {};
      const chips = [];
      if (p.damage != null) chips.push(`Dégâts ${p.damage} %`);
      if (p.cooldown) chips.push(`Recharge ${p.cooldown} s`);
      if (p.startup != null) chips.push(`Anticipation ${p.startup} i`);
      if (p.duration) chips.push(`Durée ${p.duration} s`);
      if (k === 'ult') chips.push('Jauge pleine requise');
      info.innerHTML = `<div class="si-ico">${icon(m.icon)}</div><div class="si-txt"><div class="si-slot">${SLOT_NAMES[k]}</div><h4>${m.name}</h4><p>${m.desc}</p>
        <div class="si-chips">${chips.map((c) => `<span>${c}</span>`).join('')}</div></div>`;
      info.classList.add('on');
    };
    box.querySelectorAll('.stile').forEach((b) => {
      const k = b.dataset.k;
      const act = () => { show(k); box.querySelectorAll('.stile').forEach((x) => x.classList.toggle('on', x === b)); };
      b.addEventListener('pointerenter', act);
      b.addEventListener('focus', act);
      b.addEventListener('click', () => { act(); if (k !== 'passive') this.showcase.demo(side, k); this.audio.play('uiClick'); });
    });
    show('basic');
    box.querySelector('.stile.basic').classList.add('on');
    if (def.combo) info.dataset.combo = def.combo;
  }

  /* ============ Combat ============ */
  startMatch(cfg) {
    cfg = cfg || { mode: this.sel.mode, p: this.sel.p.map((x) => ({ def: x.def, skin: x.skin })), level: this.sel.level };
    const w = this.world;
    w.clear(); this.title = null;
    w.frame = 0; w.slowmo = 0;
    w.match = { running: false, mode: cfg.mode, over: false };
    const training = cfg.mode === 'training';
    if (!training) Object.assign(w.training, { noCooldown: false, infiniteUlt: false, showHitboxes: false, lockPercent: false });
    const G = tuning.global;
    const names = ['J1', cfg.mode === 'cpu' ? 'CPU' : cfg.mode === 'training' ? 'Mannequin' : 'J2'];
    const fighters = cfg.p.map((p, i) => new Fighter(w, p.def, { slot: i, skin: p.skin, input: i === 0 ? this.p1 : this.p2, cpu: i === 1 && cfg.mode !== 'versus', name: names[i] }));
    fighters.forEach((f) => w.add(f));
    fighters[0].place(-3.1, 0.2, Math.PI / 2);
    fighters[1].place(3.1, 0.2, -Math.PI / 2);
    fighters.forEach((f) => { f.resetForRound(G.stocks); f.setState('intro'); });
    // Clavier : en solo, le joueur 1 peut aussi utiliser les flèches
    this.p1.keys = cfg.mode === 'versus' ? [KEYMAPS.p1] : [KEYMAPS.p1, KEYMAPS.p1solo];
    this.p1.az = this.p2.az = this.stage.azim;
    if (cfg.mode === 'cpu') this.src2 = new CPU(fighters[1], cfg.level);
    else if (training) { this.dummy = new Dummy(fighters[1]); this.dummy.mode = w.training.dummy || 'idle'; fighters[1].dummy = this.dummy; this.src2 = this.dummy; fighters[1].percent = w.training.dummyPercent; }
    else this.src2 = this.p2;
    this.match = { cfg, mode: cfg.mode, fighters, t: 0, phase: 'intro', endT: 0 };
    this.acc = 0;
    // Interface
    const pk = cfg.mode === 'versus' ? [keysFor(KEYMAPS.p1), keysFor(KEYMAPS.p2)] : [keysFor(KEYMAPS.p1), null];
    this.hud.setup(fighters, fighters.map((f) => this.portrait(f.def, f.skin)), { keys: pk });
    requestAnimationFrame(() => { this.stage.hudPx = this.hud.cardsEl.getBoundingClientRect().height + 18; });
    const tb = this.touch.el;
    for (const k of ['basic', 's1', 's2', 's3', 'dash', 'ult']) { const b = tb.querySelector('.tb-' + k); if (b) b.innerHTML = icon(fighters[0].kit[k].icon); }
    this.screens.fight.classList.toggle('training', training);
    this.syncTraining();
    this.go('fight');
    this.stage.mode = 'fight';
    this.stage.orbit = 0;
    this.audio.startMusic('fight');
    this.hud.hint(training ? 'Touches : <kbd>R</kbd> replacer · <kbd>F1</kbd> équilibrage · <kbd>Échap</kbd> pause' : '');
  }

  stepMatch() {
    const m = this.match, w = this.world;
    m.t++;
    if (m.phase === 'intro') {
      if (m.t === 20) this.hud.announce('Prêts ?', 'ready', 1.0);
      if (m.t === 30) this.audio.play('countdown');
      if (m.t === 80) {
        this.hud.announce('Combat !', 'go', 1.0);
        this.audio.play('fight');
        m.phase = 'fight';
        w.match.running = true;
        m.fighters.forEach((f) => f.setState('idle'));
      }
    }
    const i1 = this.p1.read();
    const i2 = this.src2.read();
    w.step([i1, i2]);
    w.updateRespawns();
    endFrame();
    if (m.mode === 'training') {
      const d = m.fighters[1];
      if (w.training.lockPercent && d.state !== 'ko') d.percent = w.training.dummyPercent;
    }
  }

  setPaused(v) {
    if (!this.match || this.match.phase === 'end') v = false;
    this.paused = v;
    this.pauseEl.classList.toggle('on', v);
    if (v) { this.audio.play('uiClick'); setTimeout(() => this.pauseEl.querySelector('[data-nav]').focus({ preventScroll: true }), 30); }
  }

  onMatchEnd(winner, loser) {
    const m = this.match; if (!m) return;
    m.phase = 'end';
    m.winner = winner; m.loser = loser;
    m.endT = 0;
    this.world.match.running = false;
  }

  /** Mise en scène de fin : ralenti, puis le vainqueur célèbre au centre de l'île. */
  updateEnd(rdt) {
    const m = this.match;
    m.endT += rdt;
    if (m.endT > 1.5 && !m.staged) {
      m.staged = true;
      const w = m.winner, l = m.loser;
      this.hud.flash('#ffffff', 0.55);
      w.interrupt && w.interrupt();
      w.place(-0.6, 0.6, -0.24); w.setState('victory'); w.invuln = 9999;
      l.place(-2.7, -1.1, 0.5); l.visible = true; l.rig.setVisible(true); l.setState('defeat');
      l.rig.spinX = l.rig.spinZ = 0;
      this.world.projectiles.forEach((p) => this.world.killProjectile(p, false));
      this.stage.focusOn(w, 999, 0.42);
      this.audio.play('victory');
      this.vfx.burst(w.pos.x, 2.2, w.pos.z, { n: 70, speed: 6, life: 2.2, size: 0.3, color: [0xffffff, 0xffe08a, new THREE.Color(w.def.accent).getHex(), 0xffb3cf], frame: [1, 6], drag: 1.2, grav: 3 });
      this.hud.vignette(0);
    }
    if (m.endT > 2.6 && !m.shown) { m.shown = true; this.showResults(); }
    if (m.staged && Math.random() < rdt * 6) {
      const w = m.winner;
      this.vfx.norm.spawn({ x: w.pos.x + rand(-3, 3), y: 4, z: w.pos.z + rand(-2, 2), vx: rand(-0.3, 0.3), vy: -rand(0.8, 1.4), vz: 0, life: 4, size: 0.2, color: [0xffe08a, 0xffb3cf, 0xbfe9ff, 0xc6f2a2][Math.floor(rand(0, 4))], frame: 6, drag: 0.2, spin: rand(-4, 4), alpha: 1 });
    }
  }

  showResults() {
    const m = this.match, wf = m.winner, lf = m.loser;
    const cfg = m.cfg;
    const humanWon = cfg.mode === 'versus' || wf.slot === 0;
    const scr = this.screens.results;
    // Victoires et styles débloqués (aucun effet sur le jeu)
    let unlocked = [];
    if (humanWon) {
      const before = save.addWin(wf.def.id);
      unlocked = wf.def.skins.filter((s) => s.unlock > before && s.unlock <= before + 1);
    }
    const title = cfg.mode === 'versus' ? `Victoire de ${wf.slot === 0 ? 'Joueur 1' : 'Joueur 2'}` : humanWon ? 'Victoire !' : 'Défaite';
    const row = (f) => `<div class="rs-col" style="--accent:${f.def.accent};--team:${TEAM_COLORS[f.slot]}">
        <div class="rs-head"><img alt="" src="${this.portrait(f.def, f.skin)}"><span><b>${f.def.name}</b><em>${f.label}</em></span></div>
        <dl><div><dt>Dégâts infligés</dt><dd>${Math.round(f.stats_.dealt)} %</dd></div>
        <div><dt>Coups portés</dt><dd>${f.stats_.hits}</dd></div>
        <div><dt>Plus long combo</dt><dd>${f.stats_.maxCombo}</dd></div>
        <div><dt>Éjections</dt><dd>${f.stats_.kos}</dd></div></dl></div>`;
    scr.className = 'screen results ' + (humanWon ? 'win' : 'lose');
    scr.innerHTML = `
      <div class="rs-banner" style="--accent:${wf.def.accent}"><div class="rs-rays"></div><h1>${title}</h1><p>${wf.def.name}, ${wf.def.title.toLowerCase()}</p></div>
      <div class="rs-panel">
        <div class="rs-stats">${row(m.fighters[0])}${row(m.fighters[1])}</div>
        ${unlocked.map((s) => `<div class="unlock"><img alt="" src="${this.portrait(wf.def, s.id)}"><span><em>Nouveau style débloqué</em><b>${s.name}</b></span></div>`).join('')}
        <div class="rs-actions">
          <button class="mbtn primary" data-nav data-r="again">${UI.restart}<span><b>Revanche</b></span></button>
          <button class="mbtn" data-nav data-r="select">${UI.users}<span><b>Changer de champions</b></span></button>
          <button class="mbtn ghost" data-nav data-r="title">${UI.home}<span><b>Menu</b></span></button>
        </div>
      </div>`;
    if (unlocked.length) setTimeout(() => this.audio.play('unlock'), 600);
    scr.querySelectorAll('[data-r]').forEach((b) => b.addEventListener('click', () => {
      const r = b.dataset.r;
      this.audio.play(r === 'title' ? 'uiBack' : 'uiClick');
      if (r === 'again') this.startMatch(cfg);
      if (r === 'select') this.go('select');
      if (r === 'title') this.go('title');
    }));
    this.hud.show(false);
    this.touch.show(false);
    this.screen = 'results';
    for (const k in this.screens) this.screens[k].classList.toggle('on', k === 'results');
    setTimeout(() => { const b = scr.querySelector('[data-nav]'); b && b.focus({ preventScroll: true }); }, 400);
  }

  /* ============ Entraînement ============ */
  bindTraining(el) {
    const w = this.world;
    el.querySelectorAll('input[type=checkbox][data-t]').forEach((c) => c.addEventListener('change', () => { w.training[c.dataset.t] = c.checked; this.audio.play('uiClick'); }));
    el.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', () => {
      w.training.dummy = b.dataset.d; if (this.dummy) this.dummy.mode = b.dataset.d; this.syncTraining(); this.audio.play('uiClick');
    }));
    const r = el.querySelector('.train-pct input'), out = el.querySelector('.train-pct b');
    r.addEventListener('input', () => {
      w.training.dummyPercent = +r.value; out.textContent = r.value + ' %';
      if (this.match && this.match.mode === 'training') this.match.fighters[1].percent = +r.value;
    });
    el.querySelector('[data-a=reset]').addEventListener('click', () => this.resetTraining());
    el.querySelector('[data-a=debug]').addEventListener('click', () => this.debug.toggle(true));
    el.querySelector('.train-fold').addEventListener('click', () => el.classList.toggle('folded'));
    el.addEventListener('keydown', (e) => { if (e.code !== 'Escape') e.stopPropagation(); });
  }
  syncTraining() {
    const el = this.screens.fight.querySelector('.train'), t = this.world.training;
    el.querySelectorAll('input[type=checkbox][data-t]').forEach((c) => { c.checked = !!t[c.dataset.t]; });
    el.querySelectorAll('[data-d]').forEach((b) => b.classList.toggle('on', b.dataset.d === t.dummy));
    el.querySelector('.train-pct input').value = t.dummyPercent;
    el.querySelector('.train-pct b').textContent = t.dummyPercent + ' %';
  }
  resetTraining() {
    const m = this.match; if (!m) return;
    const [a, b] = m.fighters;
    for (const f of [a, b]) { f.interrupt && f.interrupt(); f.visible = true; f.rig.setVisible(true); f.rig.spinX = f.rig.spinZ = 0; f.setState('idle'); f.status = {}; }
    a.place(-2.4, 0, Math.PI / 2); b.place(2.4, 0, -Math.PI / 2);
    b.percent = this.world.training.dummyPercent; a.percent = 0;
    this.world.projectiles.forEach((p) => this.world.killProjectile(p, false));
    this.vfx.respawn(a); this.vfx.respawn(b);
    this.audio.play('respawn');
  }
  frameData(e) {
    const el = this.screens.fight.querySelector('.fd-body');
    const mv = e.a.move;
    const p = mv ? mv.p : {};
    const rows = [
      ['Coup', mv ? mv.def.name : e.h.projectile ? 'Projectile' : '—'],
      ['Dégâts', `${e.dmg.toFixed(1)} %`],
      ['Éjection', e.kb.toFixed(1)],
      ['Étourdissement', `${Math.round(e.t.stun || 0)} i`],
    ];
    if (p.startup != null) rows.push(['Anticip. / actif / récup.', `${p.startup} / ${p.active || '–'} / ${p.recovery || '–'}`]);
    rows.push(['Combo', `${e.t.combo.hits} coup${e.t.combo.hits > 1 ? 's' : ''}`]);
    el.innerHTML = rows.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
  }

  /* ============ Fenêtres : réglages, commandes ============ */
  openModal(node) {
    this.closeModal();
    const wrap = h('<div class="overlay modal on"><div class="panel wide"></div></div>');
    wrap.firstElementChild.appendChild(node);
    const x = h(`<button class="ibtn close" data-nav aria-label="Fermer">${UI.close}</button>`);
    x.addEventListener('click', () => { this.audio.play('uiBack'); this.closeModal(); });
    wrap.firstElementChild.appendChild(x);
    wrap.addEventListener('pointerdown', (e) => { if (e.target === wrap) this.closeModal(); });
    this.ui.appendChild(wrap);
    this.modal = wrap;
    setTimeout(() => { const b = wrap.querySelector('[data-nav]'); b && b.focus({ preventScroll: true }); }, 30);
  }
  closeModal() { if (this.modal) { this.modal.remove(); this.modal = null; } }

  openSettings() {
    const s = save.settings;
    const node = h(`<div class="settings"><h2>Réglages</h2>
      <div class="set-grid">
        <label class="srow"><span>Effets sonores</span><input type="range" min="0" max="1" step="0.05" data-s="sfx" value="${s.sfx}"></label>
        <label class="srow"><span>Musique</span><input type="range" min="0" max="1" step="0.05" data-s="music" value="${s.music}"></label>
        <label class="srow"><span>Tremblements d’écran</span><input type="range" min="0" max="1.5" step="0.05" data-s="shake" value="${s.shake}"></label>
        <div class="srow"><span>Qualité graphique</span><div class="pills" data-p="quality">${Object.entries(QUALITY).map(([k, v]) => `<button data-nav data-v="${k}" class="${s.quality === k ? 'on' : ''}">${v}</button>`).join('')}</div></div>
        <div class="srow"><span>Ambiance de l’île</span><div class="pills" data-p="ambience">${Object.entries(AMBIENCES).map(([k, a]) => `<button data-nav data-v="${k}" class="${(s.ambience || 'aube') === k ? 'on' : ''}" title="${a.desc}">${a.label}</button>`).join('')}</div></div>
        <div class="srow"><span>Commandes tactiles</span><div class="pills" data-p="touch">${[['auto', 'Auto'], ['on', 'Toujours'], ['off', 'Jamais']].map(([k, v]) => `<button data-nav data-v="${k}" class="${s.touch === k ? 'on' : ''}">${v}</button>`).join('')}</div></div>
        <label class="tg"><input type="checkbox" data-s="vibration" ${s.vibration ? 'checked' : ''}><span></span>Vibrations (manette et mobile)</label>
        <label class="tg"><input type="checkbox" data-s="hints" ${s.hints ? 'checked' : ''}><span></span>Afficher les touches en combat</label>
      </div></div>`);
    node.querySelectorAll('input[type=range][data-s]').forEach((r) => r.addEventListener('input', () => { save.set(r.dataset.s, +r.value); this.applySettings(); }));
    node.querySelectorAll('input[type=range][data-s="sfx"]').forEach((r) => r.addEventListener('change', () => this.audio.play('hit')));
    node.querySelectorAll('input[type=checkbox][data-s]').forEach((c) => c.addEventListener('change', () => { save.set(c.dataset.s, c.checked); this.applySettings(); this.audio.play('uiClick'); }));
    node.querySelectorAll('.pills[data-p]').forEach((p) => p.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
      save.set(p.dataset.p, b.dataset.v); this.applySettings(); this.audio.play('uiClick');
      p.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      if (this.screen === 'fight') this.touch.show(this.touchWanted());
      if (this.screen === 'select') this.renderAmbience();
    })));
    this.openModal(node);
  }

  openHowTo() {
    const k = (c) => `<kbd>${keyLabel(c)}</kbd>`;
    const P1 = KEYMAPS.p1, P2 = KEYMAPS.p2;
    const line = (n, a, b, pad) => `<tr><th>${n}</th><td>${a}</td><td>${b}</td><td>${pad}</td></tr>`;
    const node = h(`<div class="howto"><h2>Comment jouer</h2>
      <p class="lead">Chaque coup encaissé fait grimper votre <b>pourcentage</b> : plus il est haut, plus vous serez projeté loin. Poussez l’adversaire hors de l’île pour lui retirer une vie. Le dernier debout gagne.</p>
      <table class="keys"><thead><tr><th></th><th>Joueur 1</th><th>Joueur 2</th><th>Manette</th></tr></thead><tbody>
        ${line('Se déplacer', `${k('KeyW')}${k('KeyA')}${k('KeyS')}${k('KeyD')} <small>ou flèches en solo</small>`, '<kbd>↑</kbd><kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd>', 'Stick gauche')}
        ${line('Attaque de base', k(P1.basic[0]), `${k(P2.basic[0])} ou ${k(P2.basic[1])}`, 'A')}
        ${line('Compétence 1', k(P1.s1[0]), `${k(P2.s1[0])} ou ${k(P2.s1[1])}`, 'X')}
        ${line('Compétence 2', k(P1.s2[0]), `${k(P2.s2[0])} ou ${k(P2.s2[1])}`, 'Y')}
        ${line('Compétence 3', k(P1.s3[0]), `${k(P2.s3[0])} ou ${k(P2.s3[1])}`, 'B')}
        ${line('Dash', k(P1.dash[0]), `${k(P2.dash[0])} ou Maj droite`, 'RB / RT')}
        ${line('Ultime', k(P1.ult[0]), `${k(P2.ult[0])} ou ${k(P2.ult[1])}`, 'LB / LT')}
      </tbody></table>
      <div class="tips">
        <div>${UI.bolt}<p><b>Visez avec le déplacement.</b> Sans direction, les coups se tournent vers l’adversaire proche.</p></div>
        <div>${UI.star}<p><b>Projeté hors de l’île ?</b> Un dash dans les airs vous ramène vers le bord, une fois par saut.</p></div>
        <div>${UI.target}<p><b>Les coups puissants s’annoncent</b> par un cercle au sol : esquivez en dash ou contrez.</p></div>
        <div>${UI.trophy}<p><b>Les ultimes</b> se chargent en frappant et en encaissant. Ils sont forts, jamais garantis.</p></div>
      </div>
      <p class="small">Pause : <kbd>Échap</kbd> · Panneau d’équilibrage : <kbd>F1</kbd> · Sur mobile, un joystick et des boutons apparaissent en combat.</p></div>`);
    this.openModal(node);
  }

  /* ============ Portraits (rendus depuis les modèles 3D, mis en cache) ============ */
  portrait(def, skin) {
    const key = def.id + ':' + skin;
    if (!this.portraits[key]) {
      if (!this.showcase) this.showcase = new Showcase(this.screens.select.querySelector('.showcase'), this.audio);
      this.portraits[key] = this.showcase.portrait(def, skin);
    }
    return this.portraits[key];
  }

  /* ============ Boucle principale ============ */
  loop(now) {
    requestAnimationFrame(this.loop);
    const rdt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    this.t += rdt;
    const w = this.world;
    const scr = this.screen;
    const fightLike = (scr === 'fight' || scr === 'results') && this.match;
    // Échelle de temps : ralenti décisif, vitesse de jeu réglable
    let ts = tuning.global.timeScale;
    if (w.slowmo > 0) { ts *= 0.3; w.slowmo -= rdt; if (w.slowmo <= 0) this.hud.vignette(0); }
    w.timeScaleVis = ts;
    this.pollPadMenu();
    if (fightLike && !this.paused) {
      this.acc += rdt * ts;
      let n = 0;
      while (this.acc >= DT && n < 5) { this.stepMatch(); this.acc -= DT; n++; }
      if (n >= 5) this.acc = 0;
      if (this.match && this.match.phase === 'end') this.updateEnd(rdt);
    } else if (scr === 'title' && this.title) {
      this.acc += rdt;
      let n = 0;
      while (this.acc >= DT && n < 4) { w.step(this.titleInputs()); this.acc -= DT; n++; }
      if (n >= 4) this.acc = 0;
      endFrame();
    } else {
      endFrame();
    }
    const alpha = clamp(this.acc / DT, 0, 1);
    for (const f of w.fighters) f.animate(rdt, (fightLike || this.title) && !this.paused ? alpha : 1);
    const vdt = this.paused ? 0 : rdt * ts;
    this.vfx.update(vdt, w.fighters);
    this.arena.update(this.paused ? 0 : rdt, this.vfx);
    // Caméra
    const st = this.stage;
    if (scr === 'fight' || (scr === 'results' && !(this.match && this.match.staged))) st.frameFight(w.fighters);
    else if (scr === 'results') { st.goal.target.set(0.2, 0.4, 0.4); }
    else {
      // Menus : lent travelling autour de l'île
      st.goal.target.set(scr === 'title' ? -2.6 * Math.min(1, st.aspect / 1.4) : 0, 0.4, 0.5);
      st.goal.viewH = scr === 'title' ? 8.2 : 13;
      st.orbit = Math.sin(this.t * 0.06) * 0.28;
    }
    if (scr === 'fight') st.orbit = damp(st.orbit, 0, 2, rdt);
    st.update(this.paused ? 0 : rdt);
    this.vfx.setScale(st.pxPerUnit());
    sharedUniforms.uTime.value += this.paused ? 0 : rdt;
    if (scr === 'fight' && this.match) {
      this.hud.update(rdt, this.match.mode === 'training');
      if (this.touch.el.classList.contains('on')) this.updateTouchCooldowns();
    }
    st.render();
    if (scr === 'select' && this.showcase) { this.showcase.update(rdt); this.showcase.render(); }
    this.autoQuality(rdt);
  }

  /** Recharges et jauge d'ultime directement sur les boutons tactiles. */
  updateTouchCooldowns() {
    const f = this.match.fighters[0], w = this.world;
    for (const k of ['s1', 's2', 's3', 'dash', 'ult']) {
      const b = this.touch.el.querySelector('.tb-' + k); if (!b) continue;
      let frac = 0;
      if (k === 'ult') frac = w.training.infiniteUlt ? 0 : 1 - f.ult / 100;
      else if (f.cd[k] > 0 && !w.training.noCooldown) frac = f.cd[k] / Math.max(1, f.cdMax[k]);
      b.style.setProperty('--cd', (frac * 360).toFixed(1) + 'deg');
    }
  }

  /** Qualité automatique : baisse la résolution si le jeu n'atteint pas une fluidité suffisante. */
  autoQuality(rdt) {
    if (save.settings.quality !== 'auto') return;
    const p = this.perf;
    p.acc += rdt; p.n++;
    if (p.cool > 0) { p.cool -= rdt; return; }
    if (p.acc >= 2) {
      const avg = p.acc / p.n;
      p.acc = 0; p.n = 0;
      if (avg > 1 / 45 && p.level > 0.5) { p.level = p.level > 0.75 ? 0.75 : 0.5; this.stage.setQuality(p.level); p.cool = 3; }
      else if (avg < 1 / 58 && p.level < 1) { p.level = p.level < 0.75 ? 0.75 : 1; this.stage.setQuality(p.level); p.cool = 6; }
    }
  }

  /** Manette dans les menus : croix/stick pour naviguer, A pour valider, B/Start pour revenir ou mettre en pause. */
  pollPadMenu() {
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find((g) => g) : null;
    if (!gp) return;
    const b = (i) => gp.buttons[i] && gp.buttons[i].pressed;
    const prev = this.padPrev || {};
    const now = { start: b(9), a: b(0), b: b(1), up: b(12) || gp.axes[1] < -0.6, down: b(13) || gp.axes[1] > 0.6, left: b(14) || gp.axes[0] < -0.6, right: b(15) || gp.axes[0] > 0.6 };
    const edge = (k) => now[k] && !prev[k];
    this.padPrev = now;
    if (edge('start')) { if (this.screen === 'fight') this.setPaused(!this.paused); else if (this.screen === 'boot') this.enter(); }
    if (this.screen === 'fight' && !this.paused) return;
    const fake = (code) => this.menuKey({ code, preventDefault() {}, shiftKey: false });
    if (edge('down') || edge('right')) fake('ArrowDown');
    if (edge('up') || edge('left')) fake('ArrowUp');
    if (edge('a')) { if (this.screen === 'boot') this.enter(); else fake('Enter'); }
    if (edge('b')) { if (this.modal) this.closeModal(); else if (this.paused) this.setPaused(false); else if (this.screen === 'select') this.go('title'); }
  }
}
