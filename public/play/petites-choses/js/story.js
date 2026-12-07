// Le metteur en scène : ordre des moments, fondus, sauvegarde aux points de reprise, rituel des gommettes, carnet.
import { G, SAVE, save, wipe, clearTimers, sleep, until, camSet } from './engine.js';
import { audio } from './audio.js';
import { setHaptics } from './haptics.js';
import { carnetButton, settingsSheet, hush, pulseCarnet, lineTap } from './ui.js';
import { Carnet } from './carnet.js';
import { Wake, Autopilot } from './scenes1.js';
import { Title } from './menu.js';
import { Carton, Tresor, Letter, Realize } from './scenes2.js';
import { Curtains, Cafe, Pluie } from './scenes3.js';
import { Chat, Night, Retour } from './scenes4.js';
import { roomKeys } from './room.js';
import { Porte, Flaques } from './scenes5.js';
import { Chien, Message, Toit } from './scenes6.js';
import { Retrouvailles, Plante } from './scenes7.js';
import { Bulles, Fruits } from './scenes8.js';
import { Gateau, Vinyle } from './scenes9.js';
import { Herbe, Couchant } from './scenes10.js';

/** Une même scène sous plusieurs noms (les retours à la chambre) : chaque nom fixe ses options. */
const alias = (C, o) => function (dir, opts = {}) { return new C(dir, { ...o, ...opts }); };
const SCENES = { title: Title, wake: Wake, autopilot: Autopilot, carton: Carton, tresor: Tresor, letter: Letter, realize: Realize, curtains: Curtains, cafe: Cafe, pluie: Pluie, chat: Chat, night: Night, porte: Porte, flaques: Flaques, chien: Chien, message: Message, toit: Toit,
  retrouvailles: Retrouvailles, plante: Plante, bulles: Bulles, fruits: Fruits, gateau: Gateau, vinyle: Vinyle, herbe: Herbe, couchant: Couchant,
  retour: alias(Retour, { v: 1 }), retour2: alias(Retour, { v: 2 }), retour3: alias(Retour, { v: 3 }) };
// On revient régulièrement dans la chambre (même cadre) : après le toit, après les oranges, et à la toute fin.
export const ORDER = ['wake', 'autopilot', 'carton', 'tresor', 'letter', 'realize', 'curtains', 'cafe', 'pluie', 'chat', 'night', 'porte', 'flaques', 'chien', 'message', 'toit', 'retour',
  'retrouvailles', 'plante', 'bulles', 'fruits', 'retour2', 'gateau', 'vinyle', 'herbe', 'couchant', 'retour3'];
/** Les moments qui se passent dans la chambre (pour savoir ce que le joueur y a déjà vu). */
const ROOMS = ['wake', 'curtains', 'night', 'retour', 'retour2', 'retour3'];
const ALL = { or: 1, peche: 1, ciel: 1, sauge: 1, rose: 1 };
// État du monde au début de chaque moment (pour reprendre une partie ou sauter à un moment en test).
const PRE = {
  wake: [0.03, {}, []], autopilot: [0.03, {}, []], carton: [0.04, {}, []], tresor: [0.05, {}, []], letter: [0.06, {}, []], realize: [0.08, {}, []],
  curtains: [0.2, { or: 1 }, ['soleil']], cafe: [0.28, { or: 1 }, ['soleil']], pluie: [0.46, { or: 1, peche: 1 }, ['soleil', 'cafe']],
  chat: [0.6, { or: 1, peche: 1, ciel: 1, sauge: 1 }, ['soleil', 'cafe', 'pluie']], night: [0.74, ALL, ['soleil', 'cafe', 'pluie', 'chat']],
  porte: [0.8, ALL, ['soleil', 'cafe', 'pluie', 'chat']], flaques: [0.8, ALL, ['soleil', 'cafe', 'pluie', 'chat']], chien: [0.84, ALL, ['soleil', 'cafe', 'pluie', 'chat', 'flaque']],
  message: [0.88, ALL, ['soleil', 'cafe', 'pluie', 'chat', 'flaque', 'chien']], toit: [0.92, ALL, ['soleil', 'cafe', 'pluie', 'chat', 'flaque', 'chien', 'ami']],
};
// troisième partie : chaque moment ajoute sa gommette à la précédente
{ const P3 = ['retrouvailles', 'plante', 'bulles', 'fruits', 'gateau', 'vinyle', 'herbe', 'couchant']; const G3 = ['rire', 'pousse', 'bulles', 'oranges', 'gateau', 'danse', 'nuages'];
  let acc = [...PRE.toit[2], 'ciel']; P3.forEach((b, i) => { PRE[b] = [0.93 + i * 0.008, ALL, [...acc]]; if (G3[i]) acc.push(G3[i]); });
  PRE.retour = [0.93, ALL, [...PRE.retrouvailles[2]]]; PRE.retour2 = [0.96, ALL, [...PRE.gateau[2]]]; PRE.retour3 = [0.99, ALL, [...acc, 'couchant']]; }
/** Ce que la chambre montrait à la dernière visite avant ce moment (pour qu'en sautant à un moment, les nouveautés éclosent). */
function roomBefore(beat) { const i = ORDER.indexOf(beat); for (let j = i - 1; j >= 0; j--) if (ROOMS.includes(ORDER[j])) return PRE[ORDER[j]]?.[2] || []; return null; }
export const REPLAY = { cafe: 'cafe', pluie: 'pluie', chat: 'chat', soleil: 'curtains', flaque: 'flaques', chien: 'chien', ami: 'message', ciel: 'toit',
  rire: 'retrouvailles', pousse: 'plante', bulles: 'bulles', oranges: 'fruits', gateau: 'gateau', danse: 'vinyle', nuages: 'herbe', couchant: 'couchant' };

function applyWorld(warm, colors) { G.warm = G.warmT = warm; for (const k in G.color) { G.color[k] = G.colorT[k] = colors[k] || 0; } }

export const director = {
  busy: false, ended: false,
  boot(q) {
    if (q.has('reset')) { wipe(); location.replace(location.pathname); return; }
    const beat = q.get('beat');
    if (beat && SCENES[beat]) { const p = PRE[beat] || PRE.night; applyWorld(p[0], p[1]); if (!q.has('keep')) { SAVE.gom = p[2].map((id, i) => ({ id, t: Date.now() - (p[2].length - i) * 3600e3 })); const rb = roomBefore(beat); SAVE.roomSeen = rb ? roomKeys(rb) : null; SAVE.roomN = rb ? new Set(rb).size : null; } this.ended = beat === 'toit' && q.has('hub'); this.show(beat, { hub: q.has('hub') }); G.fade = 0; G.fadeT = 0; return; }
    this.show('title'); G.fade = 1; G.fadeT = 0;
  },
  /** Démarrer (depuis l'écran-titre). */
  start(restart = false) {
    audio.unlock();
    if (restart) { wipe(); Object.assign(SAVE, { beat: null, warm: 0, colors: {}, gom: [], stars: [], done: false, done2: false, done3: false, end: null, roomSeen: null, roomN: null }); }
    const beat = SAVE.beat && SCENES[SAVE.beat] ? SAVE.beat : 'wake';
    if (SAVE.beat) { const p = PRE[beat] || PRE.night; // la chaleur ne se garde pas tout à fait d'une fois sur l'autre
      applyWorld(Math.max(p[0], (SAVE.warm || 0) - 0.08), { ...p[1], ...SAVE.colors }); }
    else applyWorld(0.03, {});
    SAVE.sessions = (SAVE.sessions || 0) + 1; this.ended = !!SAVE.done3; carnetButton(SAVE.gom.length > 0, () => this.openCarnet());
    // anciennes sauvegardes : la première partie finie reprend au lendemain, la deuxième aux retrouvailles
    /* partie finie avant l'arrivée de nouveaux moments : on reprend au premier moment encore jamais vu, au lieu de rester sur le toit */
    const endI = ORDER.indexOf(SAVE.end || 'retour3');
    if (SAVE.done3 && endI >= 0 && endI < ORDER.length - 1) { SAVE.done3 = false; this.ended = false; save(); this.go(ORDER[endI + 1]); }
    else if (SAVE.done3) this.go('toit', { hub: true });
    else if (SAVE.done2 && ORDER.indexOf(beat) <= ORDER.indexOf('toit')) this.go('retrouvailles');
    else if (SAVE.done && (beat === 'night' || ORDER.indexOf(beat) < ORDER.indexOf('porte'))) this.go('porte'); else this.go(beat);
  },
  show(name, opts = {}) {
    clearTimers(); G.P.n = 0; G.P.attractors.length = 0; G.scene?.leave?.(); hush(); camSet(200, 430, 1);
    G.scene = new SCENES[name](this, opts); G.sceneName = name; G.idle = 0;
    if (ORDER.includes(name) && !opts.replay) { SAVE.beat = name; save(); }
    if (name !== 'title') carnetButton(SAVE.gom.length > 0, () => this.openCarnet());
    G.scene.enter?.();
  },
  async go(name, opts = {}) {
    if (this.busy) return; this.busy = true; G.fadeT = 1; await until(() => G.fade >= 0.999); this.busy = false; this.show(name, opts); await sleep(0.15); G.fadeT = 0;
  },
  next(opts) { const i = ORDER.indexOf(G.sceneName); const n = ORDER[i + 1]; if (n) this.go(n, opts); else this.suite(); },
  /** Fin provisoire du contenu écrit : la suite s'écrira plus tard. On se repose sur le toit, le carnet à la main. */
  async suite() { SAVE.done3 = true; SAVE.end = ORDER[ORDER.length - 1]; this.ended = true; save(); this.go('toit', { hub: true, suite: true }); },
  /** Après avoir revécu un souvenir, on revient là où on en était. */
  back() { if (SAVE.done3) this.go('toit', { hub: true }); else this.go(SAVE.beat && SCENES[SAVE.beat] ? SAVE.beat : 'wake'); },
  /** Rituel : la gommette apparaît, on la décolle, on la colle. Résout quand le carnet se referme. */
  stick(type, o = {}) {
    return new Promise((res) => { G.overlay = new Carnet('stick', { type, ...o, onClose: () => { carnetButton(true, () => this.openCarnet()); pulseCarnet(); setTimeout(res, 500); } }); });
  },
  openCarnet() {
    if (G.overlay || this.busy || G.scene?.noCarnet) return; audio.unlock();
    G.overlay = new Carnet('browse', { onReplay: (id) => { const sc = REPLAY[id]; if (sc && sc !== G.sceneName) this.go(sc, { replay: true }); }, canReplay: (id) => !!REPLAY[id] && REPLAY[id] !== G.sceneName && !G.scene?.noReplay, onGear: () => this.settings() });
  },
  settings() {
    settingsSheet(SAVE, { onSon: (v) => { SAVE.son = v; audio.setOn(v); save(); }, onVib: (v) => { SAVE.vib = v; setHaptics(v); save(); }, onRestart: () => { wipe(); location.reload(); } });
  },
  finish() { SAVE.done = true; save(); },
  finish2() { SAVE.done2 = true; save(); },
  input(type, p) {
    if (type === 'down') { G.idle = 0; if (!G.overlay && lineTap()) { this.swallow = true; return; } if (!G.overlay && !this.busy) G.hintTouch?.(p); }
    if (this.swallow) { if (type === 'up') this.swallow = false; return; } /* le toucher qui a fait avancer une réplique ne sert à rien d'autre */
    if (G.overlay) { const q = { ...p, x: (p.sx - G.W / 2) / G.scale + 200, y: (p.sy - G.H / 2) / G.scale + 430 }; G.overlay.input(type, q); return; }
    if (this.busy) return; G.scene?.[type]?.(p);
  },
  update(dt) {
    const sp = G.fadeT > G.fade ? dt / 0.7 : dt / 1.1; G.fade = G.fadeT > G.fade ? Math.min(G.fadeT, G.fade + sp) : Math.max(G.fadeT, G.fade - sp);
    G.scene?.update?.(dt);
    if (G.overlay) { G.overlay.update(dt); if (G.overlay.done) G.overlay = null; }
  },
  calm() { return !G.overlay && !this.busy && (G.sceneName === 'title' || ((G.sceneName === 'night' || G.sceneName === 'toit') && this.ended)); },
};
