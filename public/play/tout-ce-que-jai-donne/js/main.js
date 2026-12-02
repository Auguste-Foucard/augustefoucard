// TOUT CE QUE J’AI DONNÉ — démarrage, boucle, écran titre, chapitres, réglages, sauvegarde.
import { Core } from './core.js';
import { Monde } from './monde.js';
import { Scene } from './scene.js';
import { CHAPITRES } from './histoire.js';
import { Engine, prefetch } from './audio/engine.js';
import { Director } from './audio/director.js';
import { Sfx, haptic } from './audio/sfx.js';
import { clamp, damp } from './util.js';
import { glow } from './glow.js';

const KEY = 'tcjad.save.v1';
const AUTO = /[?&]auto/.test(location.search);
const save = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
save.vol = save.vol ?? 0.85;

// ---------------------------------------------------------------- le son (démarré au premier toucher : exigence de Safari)
const son = {
  async start() {
    if (this.ctx) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC({ latencyHint: 'playback' });
    const b = this.ctx.createBuffer(1, 1, 22050), s = this.ctx.createBufferSource(); s.buffer = b; s.connect(this.ctx.destination); s.start();
    await this.ctx.resume();
    this.engine = new Engine(this.ctx);
    this.music = new Director(this.engine);
    this.sfx = new Sfx(this.engine);
    this.volume(save.vol);
    this.ready = this.engine.load(['piano'], (p) => (this.progress = p), { layers: ['p'] });
    this.ready.then(async () => { await this.engine.load(['cello', 'violin'], null, { layers: ['p'] }); await this.engine.load(['piano', 'cello', 'violin']); });
    document.addEventListener('visibilitychange', () => (document.hidden ? this.ctx.suspend() : this.ctx.resume()));
  },
  volume(v) { save.vol = v; persist(); if (this.engine) this.engine.master.gain.setTargetAtTime(2.3 * v, this.ctx.currentTime, 0.05); },
  haptic(ms) { haptic(ms); },
};

// ---------------------------------------------------------------- le monde, la scène
const core = new Core(document.getElementById('jeu'));
core.setQuality(core.qualityName);
const W = new Monde(core);
const S = new Scene(core, W, son);
window.__jeu = { core, W, S, save };

let last = 0;
function loop(ts) {
  const t = ts / 1000, dt = Math.min(0.05, last ? t - last : 0.016); last = t;
  core.time += dt; core.adapt(dt);
  core.update(dt); W.update(dt, core.time); S.update(dt);
  render();
  requestAnimationFrame(loop);
}
function render() {
  const g = core.g, t = core.time;
  W.drawSky(g);
  W.drawLavis(g);
  core.apply(g);
  W.drawBack(g, t);
  for (const o of W.objets) if (!o.front) o.draw(g, t, W);
  for (const f of W.fleurs) if (!f.front) f.draw(g, t, W);
  W.drawTraits(g);
  S.drawPersos(g);
  for (const o of W.objets) if (o.front) o.draw(g, t, W);
  for (const f of W.fleurs) if (f.front) f.draw(g, t, W);
  S.drawFx(g);
  W.drawFront(g, t);
  core.post(g);
}

// ---------------------------------------------------------------- l'écran titre : un ciel, une petite lumière qui respire
function titre() {
  W.clear(); S.reset(); W.pal.to('nuit', 0.01); W.moon.show = W.moon.showT = 1;
  core.frame(-500, 500, { now: true, dy: -180 }); W.moon.x = 380; W.moon.y = 120;
  core.grade.dark = 0;
  // une petite lumière seule, qui respire, au bord du monde
  S.effet(1e9, (g) => { const t = core.time, b = 0.75 + 0.25 * Math.sin(t * 1.4); g.globalCompositeOperation = 'lighter'; glow(g, 0, 700, 160 * b, W.c.accent, 0.18); glow(g, 0, 700, 50 * b, W.c.accent, 0.4); glow(g, 0, 700, 10, [255, 255, 245], 0.9); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; });
}

// ---------------------------------------------------------------- les chapitres
const carte = document.getElementById('carte');
async function fondu(to, sec = 1.4) { const from = core.grade.dark; await S.anime(sec, (k) => (core.grade.dark = from + (to - from) * k)); }
async function montreCarte(ch) {
  if (!ch.titre) return;
  carte.querySelector('.num').textContent = ch.num; carte.querySelector('.titre').textContent = ch.titre;
  carte.classList.add('on');
  await S.wait(AUTO ? 0.5 : 3.2);
  carte.classList.remove('on');
  await S.wait(0.9);
}
async function jouer(i) {
  for (; i < CHAPITRES.length; i++) {
    const ch = CHAPITRES[i];
    save.ch = i; save.max = Math.max(save.max || 0, i); persist(); menu.maj();
    await fondu(1, 1.2);
    W.clear(); S.reset(); core.grade = { desat: 0, dark: 1, warm: 0, cold: 0, flash: 0 };
    await montreCarte(ch);
    ch.decor(S);
    window.__chapitre = ch.id;
    fondu(0, 2);
    await ch.jeu(S);
  }
  await fin();
}
async function fin() {
  await fondu(1, 2.5);
  S.clearMots();
  await S.wait(4);
  S.say('Merci de m’avoir rappelé que j’étais capable d’aimer.', { at: 'centre', who: 'final', dur: 5 });
  await S.wait(8.5);
  save.ch = 0; save.fini = true; persist();
  document.getElementById('generique').classList.add('on');
  window.__fin = true;
}

// ---------------------------------------------------------------- réglages
const menu = {
  el: document.getElementById('menu'),
  maj() {
    const ul = this.el.querySelector('ul'); ul.innerHTML = '';
    CHAPITRES.forEach((c, i) => {
      if (!c.titre) return;
      const li = document.createElement('li');
      li.textContent = (c.num ? c.num + ' — ' : '') + c.titre;
      if (i > (save.max || 0)) li.className = 'ferme';
      else li.onclick = () => { save.ch = i; persist(); location.reload(); };
      ul.appendChild(li);
    });
  },
};
document.getElementById('coin').onclick = () => { menu.maj(); menu.el.classList.toggle('on'); };
menu.el.querySelector('.fermer').onclick = () => menu.el.classList.remove('on');
const vol = menu.el.querySelector('#volume'); vol.value = save.vol; vol.oninput = () => son.volume(+vol.value);
const qual = menu.el.querySelector('#qualite'); qual.value = core.qualityName; qual.onchange = () => core.setQuality(qual.value);
menu.el.querySelector('.recommencer').onclick = () => { localStorage.removeItem(KEY); location.reload(); };
document.querySelector('#generique .rejouer').onclick = () => { save.ch = 0; persist(); location.reload(); };

// ---------------------------------------------------------------- démarrage
const ecran = document.getElementById('titre');
const reprise = /[#&]ch(\d+)/.exec(location.hash);
const depart = reprise ? +reprise[1] : save.ch || 0;
if (depart > 0) ecran.querySelector('.go').textContent = 'Reprendre';
titre();
requestAnimationFrame(loop);
prefetch(['piano'], ['p']).catch(() => {});
setTimeout(() => ecran.classList.add('on'), 100);
ecran.addEventListener('click', async () => {
  if (ecran.classList.contains('parti')) return;
  ecran.classList.add('parti');
  await son.start();
  const barre = ecran.querySelector('.charge i');
  const iv = setInterval(() => (barre.style.width = ((son.progress || 0) * 100).toFixed(0) + '%'), 100);
  await son.ready;
  clearInterval(iv);
  son.music.cue('motif', { octave: 12, vel: 0.24 });
  ecran.classList.add('out');
  await S.wait(1.4);
  ecran.remove();
  jouer(depart);
});

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
