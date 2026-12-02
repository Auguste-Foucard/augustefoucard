// TOUT CE QUE J'AVAIS — démonstration jouable.
import { Game, W, H, Snow, glow } from './game.js';
import { lightMap } from './assets.js';
import { prefetch } from './audio/engine.js';
import { Rencontre } from './scenes/s1-rencontre.js';
import { Mains } from './scenes/s-mains.js';
import { Eiffel } from './scenes/s-eiffel.js';
import { Fin } from './scenes/s-fin.js';
import { TABLEAUX } from './chapitres.js';

const game = new Game();
window.__game = game;
game.register('rencontre', new Rencontre());
game.register('mains1', new Mains('meet'));
game.register('eiffel3', new Eiffel('with'));
game.register('mains6', new Mains('apart'));
game.register('eiffel7', new Eiffel('alone'));
game.register('fin', new Fin());
for (const [k, sc] of Object.entries(TABLEAUX)) game.register(k, sc);

// Le déroulé : chaque étape est un chapitre (ou une scène d'un chapitre).
const STEPS = [
  { chapter: ['Chapitre 1', 'Toi'], scene: 'rencontre' },
  { scene: 'cafe' },
  { scene: 'messages' },
  { scene: 'promenade' },
  { scene: 'mains1' },
  { chapter: ['Chapitre 2', 'Je ne suis pas prête'], scene: 'metro' },
  { scene: 'chambre2' },
  { chapter: ['Chapitre 3', 'Je te donnerai le monde'], scene: 'billard' },
  { scene: 'vitrine' },
  { scene: 'emballer' },
  { scene: 'eiffel3' },
  { scene: 'illuminations' },
  { scene: 'cinema' },
  { scene: 'chezelle' },
  { chapter: ['Chapitre 4', 'Encore un peu'], scene: 'chambre4' },
  { scene: 'agenda' },
  { scene: 'bijou' },
  { scene: 'diner' },
  { chapter: ['Chapitre 5', 'Choisis-moi'], scene: 'telephone' },
  { scene: 'clichy' },
  { scene: 'vitre' },
  { scene: 'canape' },
  { chapter: ['Chapitre 6', 'Je ne peux pas'], scene: 'marches6' },
  { scene: 'rupture' },
  { scene: 'mains6' },
  { chapter: ['Chapitre 7', 'Partout, sauf ici'], scene: 'chambre7' },
  { scene: 'montmartre7' },
  { scene: 'billard7' },
  { scene: 'clichy7' },
  { scene: 'eiffel7' },
  { scene: 'album' },
  { scene: 'reves' },
  { chapter: ['Chapitre 8', 'Moi aussi'], scene: 'matin' },
  { scene: 'final' },
  { scene: 'fin' },
];

const title = document.getElementById('title');

// écran titre : l'illustration t00.titre, vivante (neige derrière la vitre, vapeur, flamme, lumières de la ville)
class Titre {
  async load() {
    this.img = await game.assets.get('t00.titre', { placeholder: false });
    this.snow = new Snow(260);
    this.steam = [];
  }
  update(dt) {
    if (!this.img) return;
    this.snow.update(dt, 10);
    const v = this.img.ancres.vapeur;
    if (v && Math.random() < dt * 9) this.steam.push({ x: v[0] + (Math.random() - 0.5) * 60, y: v[1], r: 30, a: 0, t: 0, ph: Math.random() * 6 });
    for (const s of this.steam) { s.t += dt; s.y -= 70 * dt; s.r += 26 * dt; s.x += Math.sin(s.t * 1.7 + s.ph) * 30 * dt; s.a = Math.min(1, s.t * 1.5) * Math.max(0, 1 - s.t / 3.2); }
    this.steam = this.steam.filter((s) => s.t < 3.2);
  }
  draw(g) {
    const im = this.img; if (!im) return;
    const t = game.time;
    g.drawImage(im.c, im.x, im.y, im.w, im.h);
    const L = lightMap(im);
    g.save(); g.globalCompositeOperation = 'lighter';
    if (L) { g.globalAlpha = 0.16 + 0.05 * Math.sin(t * 0.9) + 0.02 * Math.sin(t * 5.3); g.drawImage(L, 0, 0, W, H); g.globalAlpha = 1; }
    const b = im.ancres.bougie;
    if (b) glow(g, b[0], b[1], 260 + Math.sin(t * 11) * 14 + Math.sin(t * 17) * 8, '255,200,120', 0.32 + 0.06 * Math.sin(t * 13));
    g.restore();
    const f = im.ancres.fenetre;
    if (f) { g.save(); g.beginPath(); g.rect(f[0], f[1], f[2], f[3]); g.clip(); this.snow.draw(g, 0.85); g.restore(); }
    g.save();
    for (const s of this.steam) { const gr = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r); gr.addColorStop(0, `rgba(255,248,240,${0.16 * s.a})`); gr.addColorStop(1, 'rgba(255,248,240,0)'); g.fillStyle = gr; g.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2); }
    g.restore();
  }
}
game.register('titre', new Titre());
const loading = title.querySelector('.loading i');

async function preload(i) {
  const s = STEPS[i]; if (!s) return;
  await game.ready;
  const sc = game.scenes[s.scene];
  if (!sc.loaded && !sc.loading) { sc.loading = sc.load().then(() => (sc.loaded = true)); }
  return sc.loading;
}

async function run(from = 0) {
  for (let i = from; i < STEPS.length; i++) {
    const s = STEPS[i];
    game.save.step = i; game.persist();
    menu.update(i);
    const ready = preload(i);
    game.fadeColor = null;
    if (s.chapter) {
      game.fadeTarget = 1;
      await game.wait(0.8);
      game.scene && game.scene.exit && game.scene.exit();
      game.scene = null;
      await game.chapter(s.chapter[0], s.chapter[1]);
    }
    await ready;
    const done = new Promise((res) => (game.scenes[s.scene].done = res));
    await game.go(s.scene, { fade: s.chapter ? 0.2 : 1.4 });
    preload(i + 1);
    if (s.scene === 'fin') return;
    await done;
  }
}

// ---- chapitres (coin de page en haut à droite) ----
const menu = {
  el: document.getElementById('menu'),
  update(i) {
    game.save.reached = Math.max(game.save.reached || 0, i);
    const ul = this.el.querySelector('ul'); ul.innerHTML = '';
    STEPS.forEach((s, k) => {
      if (!s.chapter && k !== 0) return;
      const li = document.createElement('li');
      li.textContent = s.chapter ? `${s.chapter[0]} — ${s.chapter[1]}` : 'Début';
      if (k > (game.save.reached || 0)) li.classList.add('locked');
      else li.onclick = () => { location.hash = 'step' + k; location.reload(); };
      ul.appendChild(li);
    });
  },
};
document.getElementById('corner').onclick = () => { menu.update(game.save.step || 0); menu.el.classList.toggle('on'); };
menu.el.querySelector('.close').onclick = () => menu.el.classList.remove('on');
menu.el.querySelector('.restart').onclick = () => { localStorage.removeItem('tcja.save.v1'); location.hash = ''; location.reload(); };

// ---- écran titre ----
const hashStep = /step(\d+)/.exec(location.hash);
const resumeAt = hashStep ? +hashStep[1] : game.save.step || 0;
if (resumeAt > 0) title.querySelector('.start').textContent = 'Reprendre';
game.updateAlbum();
requestAnimationFrame(game.loop);
game.fade = 1; game.fadeTarget = 1;
setTimeout(() => title.classList.add('on'), 200);
// l'écran titre est utilisable dès que le catalogue est lu ; son illustration apparaît quand elle arrive,
// puis le piano (nuance moyenne) et la première scène se téléchargent pendant qu'on le regarde
game.ready.then(async () => {
  title.classList.add('ready');
  const t = game.scenes.titre; await t.load(); t.loaded = true;
  if (t.img && !game.started) { game.scene = t; game.fadeTarget = 0.06; title.classList.add('illustre'); game.focusX = W * 0.5; game.focusY = H * 0.42; }
  // le cadre de photo instantanée (t00.polaroid) habille les photos, l'album et la fin
  const pol = await game.assets.get('t00.polaroid', { placeholder: false });
  if (pol) { document.body.style.setProperty('--polaroid', `url(${pol.c.toDataURL()})`); document.body.classList.add('cadre-photo'); }
  prefetch(['piano'], ['p']).catch(() => {});
  preload(resumeAt);
});

title.addEventListener('click', async () => {
  if (title.classList.contains('go')) return;
  title.classList.add('go');
  game.started = true;
  await game.startAudio();
  const iv = setInterval(() => { loading.style.width = ((game.loadProgress || 0) * 100).toFixed(0) + '%'; }, 100);
  await game.audioReady;
  game.music.cue('motif', { octave: 0 });
  await preload(resumeAt);
  clearInterval(iv);
  title.classList.add('out');
  await game.wait(1.6);
  title.remove();
  if (hashStep) history.replaceState(null, '', location.pathname + location.search);
  run(resumeAt);
  setTimeout(() => game.loadRest(), 4000);
});

// ---- paysage conseillé sur téléphone ----
const rot = document.getElementById('rotate');
const checkRot = () => rot.classList.toggle('on', game.portrait && !rot.dismissed);
addEventListener('resize', checkRot); checkRot();
rot.onclick = () => { rot.dismissed = true; checkRot(); };

document.getElementById('fin').querySelector('.again').onclick = () => { localStorage.removeItem('tcja.save.v1'); location.hash = ''; location.reload(); };

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
