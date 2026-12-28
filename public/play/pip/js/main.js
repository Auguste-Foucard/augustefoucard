// Point d'entrée : navigation entre menus et partie, boucle d'affichage.
import { $, sheetOpen, dismissSheet } from './ui/dom.js';
import { initMenus, showTab, currentTab } from './ui/menus.js';
import { initBattle, startBattle, inBattle, tick, layout } from './ui/battle.js';
import { unlockAudio } from './audio.js';
import { Showcase } from './ui/showcase.js';

const showcase = new Showcase($('#scene'));
function mode(battle) { document.body.classList.toggle('playing', battle); $('#menu').hidden = $('#tabs').hidden = battle; $('#battle').hidden = !battle; }

initMenus((resume) => { mode(true); startBattle(resume); });
initBattle(() => { mode(false); showTab('jouer'); });
mode(false); showTab('jouer');

for (const t of ['pointerdown', 'pointerup', 'keydown']) addEventListener(t, unlockAudio, { capture: true, passive: true });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !inBattle() && sheetOpen()) dismissSheet(); });
// iOS : ni zoom au pincement, ni zoom au double toucher pendant le jeu.
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
new ResizeObserver(() => layout()).observe($('#battle'));

let last = performance.now();
function frame(now) {
  const dt = (now - last) / 1000; last = now;
  if (inBattle()) tick(dt); else if (currentTab() === 'jouer' && !sheetOpen()) showcase.tick(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
