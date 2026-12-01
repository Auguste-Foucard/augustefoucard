// TOUT CE QUE J'AVAIS — démonstration jouable.
import { Game } from './game.js';
import { Rencontre } from './scenes/s1-rencontre.js';
import { Mains } from './scenes/s-mains.js';
import { Eiffel } from './scenes/s-eiffel.js';
import { Fin } from './scenes/s-fin.js';

const game = new Game();
window.__game = game;
game.register('rencontre', new Rencontre());
game.register('mains1', new Mains('meet'));
game.register('eiffel3', new Eiffel('with'));
game.register('mains6', new Mains('apart'));
game.register('eiffel7', new Eiffel('alone'));
game.register('fin', new Fin());

// Le déroulé : chaque étape est un chapitre (ou une scène d'un chapitre).
const STEPS = [
  { chapter: ['Chapitre 1', 'Toi'], scene: 'rencontre' },
  { scene: 'mains1' },
  { chapter: ['Chapitre 3', 'Je te donnerai le monde'], scene: 'eiffel3' },
  { chapter: ['Chapitre 6', 'Je ne peux pas'], scene: 'mains6' },
  { chapter: ['Chapitre 7', 'Partout, sauf ici'], scene: 'eiffel7' },
  { scene: 'fin' },
];

const title = document.getElementById('title');

// écran titre : l'illustration t00.titre (si elle existe) apparaît doucement derrière le titre
class Titre {
  async load() { this.img = await game.assets.get('t00.titre', { placeholder: false }); }
  draw(g) { if (this.img) { g.globalAlpha = 1; g.drawImage(this.img.c, this.img.x, this.img.y, this.img.w, this.img.h); } }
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
game.ready.then(async () => {
  const t = game.scenes.titre; await t.load(); t.loaded = true;
  if (t.img) { game.scene = t; game.fadeTarget = 0.5; }
  await preload(resumeAt);
  title.classList.add('ready');
});

title.addEventListener('click', async () => {
  if (title.classList.contains('go')) return;
  title.classList.add('go');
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
});

// ---- paysage conseillé sur téléphone ----
const rot = document.getElementById('rotate');
const checkRot = () => rot.classList.toggle('on', game.portrait && !rot.dismissed);
addEventListener('resize', checkRot); checkRot();
rot.onclick = () => { rot.dismissed = true; checkRot(); };

document.getElementById('fin').querySelector('.again').onclick = () => { localStorage.removeItem('tcja.save.v1'); location.hash = ''; location.reload(); };

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
