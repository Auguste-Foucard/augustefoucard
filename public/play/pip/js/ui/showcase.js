// Scène d'accueil : une vraie petite partie, jouée par le moteur avec la composition du joueur.
import { Game } from '../engine/game.js';
import { Renderer } from '../render/renderer.js';
import { save } from '../save.js';

const PARADE = ['standard', 'standard', 'rapide', 'tank', 'standard', 'blinde', 'diviseur', 'regenerateur'];
export class Showcase {
  constructor(canvas) { this.rd = new Renderer(canvas); this.cv = canvas; this.key = ''; }
  reset() {
    this.key = save.deck.join();
    const g = new Game({ deck: save.deck, map: 'vitrine', seed: 7 });
    save.deck.slice(0, 5).forEach((f, i) => g.addDie(f, [3, 2, 1, 4, 2][i], [1, 0, 2, 5, 4][i]));
    g.wave = 4; g.phase = 'wave'; g.waveTime = 0; g.lives = 1e9;
    g.queue = Array.from({ length: 9 }, (_, i) => ({ type: PARADE[i % PARADE.length], at: i * 1.1, mul: 1.5 }));
    this.g = g; this.n = 9; this.size = '';
    this.rd.setGame(g);
    for (let i = 0; i < 260; i++) g.update(1 / 60);
    g.events = [];
  }
  tick(dt) {
    if (this.key !== save.deck.join()) this.reset();
    const g = this.g, size = `${this.cv.clientWidth}x${this.cv.clientHeight}`;
    if (size !== this.size) { this.size = size; this.rd.resize(0, 0); }
    dt = Math.min(0.05, dt);
    while (g.queue.length < 5) { const t = PARADE[this.n % PARADE.length]; g.queue.push({ type: t, at: Math.max(g.waveTime, g.queue.at(-1)?.at ?? 0) + 1.1, mul: 1.5 }); this.n++; }
    g.update(dt); g.energy = 0;
    for (const ev of g.events) if (ev.type !== 'leak') this.rd.onEvent(ev);
    g.events = [];
    this.rd.draw(dt);
  }
}
