// Troisième partie (en cours d'écriture) : scènes provisoires qui passent simplement à la suite.
import { sleep } from './engine.js';
import { card } from './ui.js';

class Stub {
  constructor(dir, opts = {}) { this.dir = dir; this.opts = opts; }
  async enter() { await card('bientôt', this.constructor.title || '', 0.6); await sleep(0.2); this.dir.next(); }
  draw() { }
}
export class Retrouvailles extends Stub { static title = 'retrouvailles'; }
export class Plante extends Stub { static title = 'plante'; }
