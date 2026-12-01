// Fin de la démonstration : l'album, posé sur la table. Le thème revient au piano, seul.
import { W, H, Snow } from '../game.js';

export class Fin {
  async load() { this.snow = new Snow(60); }
  enter() {
    const g = this.game;
    g.grade.warm = 0.05;
    g.sfx.ambience({ hush: 0.6, city: 0.15 }, 4);
    g.sfx.setDistance(0.3, 3);
    g.music.flags = { ending: false };
    g.music.set({ color: 0, dissolve: 0, fragility: 0.15, intensity: 0.4 });
    g.music.goTo('reconstruction', { at: 'bar', fade: 2 });
    const el = document.getElementById('fin');
    const spread = el.querySelector('.spread');
    spread.innerHTML = '';
    const list = g.photos.slice(-6);
    list.forEach((p, i) => {
      const d = document.createElement('figure');
      const im = new Image(); im.src = p.src; d.appendChild(im);
      d.style.setProperty('--r', ((i % 2 ? 1 : -1) * (2 + (i * 7) % 6)) + 'deg');
      d.style.animationDelay = 1.2 + i * 0.9 + 's';
      spread.appendChild(d);
    });
    el.classList.add('on');
    this.t = 0;
    setTimeout(() => { g.music.p.color = 0.6; }, 9000);
    setTimeout(() => { g.music.flag('ending'); }, 30000);
  }
  exit() { document.getElementById('fin').classList.remove('on'); }
  update(dt) { this.t += dt; this.snow.update(dt); }
  draw(g) {
    g.fillStyle = '#e8ddd0'; g.fillRect(-400, -400, W + 800, H + 800);
    this.snow.draw(g, 0.25);
  }
}
