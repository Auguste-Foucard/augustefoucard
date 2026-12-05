/* --------------------------------------------------------------------------
   Noisette : contrôleur d'animation du chien (rig SVG en calques).
   Principes : respiration (animation secondaire), clignements irréguliers,
   oreilles en ressort (follow-through), queue à amplitude amortie,
   sauts avec anticipation / squash & stretch / réception.
   -------------------------------------------------------------------------- */
import { dog as dogSVG, DOG_VB, DOG_PIVOTS as PV } from './art/characters.js';
import { Spring, onFrame, reduced, rand } from './anim.js';

const f = (n) => Math.round(n * 100) / 100;

export class Dog {
  /** host : élément <svg> (ou conteneur) dans lequel dessiner Noisette. */
  constructor(svg, opts = {}) {
    this.svg = svg;
    if (!svg.getAttribute('viewBox')) svg.setAttribute('viewBox', DOG_VB);
    svg.innerHTML = dogSVG(opts.id || 'noisette');
    const q = (n) => svg.querySelector(`[data-part="${n}"]`);
    this.p = { root: q('root'), tail: q('tail'), body: q('body'), legs: q('legs'), head: q('head'), earL: q('earL'), earR: q('earR'), face: q('face'), eyes: q('eyes') };
    this.v = { eo: svg.querySelector('.eo'), eh: svg.querySelector('.eh'), ec: svg.querySelector('.ec'), eb: svg.querySelector('.eb'), tongue: svg.querySelector('.tongue'), mo: svg.querySelector('.mo') };

    this.t = rand(0, 10);
    this.tempo = 1;
    this.headRot = new Spring(0, 90, 11);
    this.headY = new Spring(0, 120, 12);
    this.lookX = new Spring(0, 70, 12);
    this.lookY = new Spring(0, 70, 12);
    this.earL = new Spring(0, 60, 4.2);
    this.earR = new Spring(0, 60, 4.2);
    this.wagAmp = new Spring(0, 30, 9);
    this.sx = new Spring(1, 260, 13);
    this.sy = new Spring(1, 260, 13);
    this.x = 0;
    this.y = 0;
    this.earBase = 0;
    this.wagBase = 0;
    this.blinkT = rand(1, 3);
    this.blinkPhase = -1;
    this.eyesMode = 'open';
    this.mood = 'idle';
    this.hops = [];
    this.burst = 0;
    this.tiltT = 0;
    this.sleeping = false;
    this.target = null;
    this.stop = opts.manual ? null : onFrame((dt) => this.update(dt));
  }

  destroy() {
    this.stop?.();
  }

  /* ---------- états ---------- */
  setEyes(mode) {
    if (mode === this.eyesMode) return;
    this.eyesMode = mode;
    this.v.eo.style.display = mode === 'open' ? '' : 'none';
    this.v.eh.style.display = mode === 'happy' ? '' : 'none';
    this.v.ec.style.display = mode === 'closed' ? '' : 'none';
  }
  setTongue(on) {
    this.v.tongue.style.display = on ? '' : 'none';
  }
  setBrows(on) {
    this.v.eb.style.display = on ? '' : 'none';
  }
  setMouthO(on) {
    this.v.mo.style.display = on ? '' : 'none';
  }

  /** Regarder un point (coordonnées normalisées -1..1). null = le joueur. */
  look(x, y) {
    this.lookX.target = Math.max(-1, Math.min(1, x));
    this.lookY.target = Math.max(-1, Math.min(1, y));
  }
  lookAtPlayer() {
    this.look(0, 0.15);
  }
  /** Les oreilles réagissent (bruit, événement). */
  perk(force = 1) {
    this.earL.kick(160 * force);
    this.earR.kick(-160 * force);
  }
  /** Tête penchée (grain manqué, échec) : tendre et curieux. */
  tilt(dur = 1.3, angle = 15) {
    if (this.sleeping) return;
    this.tiltT = dur;
    this.headRot.target = angle;
    this.earBase = -5;
    this.setBrows(true);
  }
  /** Joie : yeux rieurs, langue, queue qui remue. */
  happy(dur = 1.4) {
    if (this.sleeping) this.wake();
    this.mood = 'happy';
    this.happyT = dur;
    this.setEyes('happy');
    this.setTongue(true);
    this.setBrows(false);
    this.wagBase = 26;
    this.perk(0.7);
  }
  /** Petits sauts de bonheur. */
  hop(n = 1, h = 16) {
    if (reduced.matches) return;
    for (let i = 0; i < n; i++) this.hops.push({ h: h * (1 - i * 0.12), t: 0 });
  }
  celebrate() {
    this.happy(4);
    this.hop(3, 22);
  }
  sleep() {
    this.sleeping = true;
    this.setEyes('closed');
    this.setTongue(false);
    this.setBrows(false);
    this.headRot.target = -7;
    this.headY.target = 3.5;
    this.earBase = -6;
    this.wagBase = 0;
  }
  wake() {
    if (!this.sleeping) return;
    this.sleeping = false;
    this.setEyes('open');
    this.headRot.target = 0;
    this.headY.target = 0;
    this.earBase = 0;
    this.perk(1.4);
    this.hop(1, 10);
  }
  /** Surprise : bouche en « o », oreilles dressées. */
  surprise(dur = 0.9) {
    this.setMouthO(true);
    this.perk(1.2);
    this.headY.kick(-40);
    clearTimeout(this._so);
    this._so = setTimeout(() => this.setMouthO(false), dur * 1000);
  }
  /** Remue la queue un instant (animation secondaire d'attente). */
  wag(dur = 1) {
    this.burst = Math.max(this.burst, dur);
  }

  /* ---------- boucle ---------- */
  update(dt) {
    const still = reduced.matches;
    const T = (this.t += dt * this.tempo);
    // respiration (plus lente et profonde en dormant)
    const br = this.sleeping ? Math.sin(T * 1.3) : Math.sin(T * 2.3);
    const bAmp = still ? 0 : this.sleeping ? 1.8 : 1;

    // clignements irréguliers (parfois doubles)
    if (!this.sleeping && this.eyesMode === 'open' && !still) {
      this.blinkT -= dt;
      if (this.blinkT <= 0 && this.blinkPhase < 0) {
        this.blinkPhase = 0;
        this.blinkT = Math.random() < 0.2 ? 0.28 : rand(1.8, 5.2);
      }
    }
    let eyeS = 1;
    if (this.blinkPhase >= 0) {
      this.blinkPhase += dt / 0.15;
      eyeS = Math.max(0.08, Math.abs(1 - this.blinkPhase * 2));
      if (this.blinkPhase >= 1) this.blinkPhase = -1;
    }

    // humeurs temporisées
    if (this.tiltT > 0) {
      this.tiltT -= dt;
      if (this.tiltT <= 0) {
        this.headRot.target = 0;
        this.earBase = 0;
        this.setBrows(false);
      }
    }
    if (this.happyT > 0) {
      this.happyT -= dt;
      if (this.happyT <= 0) {
        this.mood = 'idle';
        this.setEyes(this.sleeping ? 'closed' : 'open');
        this.setTongue(false);
        this.wagBase = 0;
      }
    }
    if (this.burst > 0) this.burst -= dt;
    this.wagAmp.target = still ? 0 : Math.max(this.wagBase, this.burst > 0 ? 20 : 0);

    // sauts : anticipation → envol étiré → réception écrasée
    let hy = 0;
    if (this.hops.length) {
      const hp = this.hops[0];
      hp.t += dt;
      const a = 0.1;
      const air = 0.34;
      if (hp.t < a) {
        this.sx.target = 1.1;
        this.sy.target = 0.86;
      } else if (hp.t < a + air) {
        const k = (hp.t - a) / air;
        hy = -hp.h * 4 * k * (1 - k);
        this.sx.target = 0.94;
        this.sy.target = 1.1;
      } else {
        this.sx.kick(1.6);
        this.sy.kick(-2.4);
        this.sx.target = 1;
        this.sy.target = 1;
        this.earL.kick(-120);
        this.earR.kick(120);
        this.hops.shift();
      }
    }

    // ressorts
    this.headRot.step(dt);
    this.headY.step(dt);
    this.lookX.step(dt);
    this.lookY.step(dt);
    this.wagAmp.step(dt);
    const sx = this.sx.step(dt);
    const sy = this.sy.step(dt);
    // oreilles : suivent la tête avec retard (follow-through) + base
    const hr = this.headRot.x;
    this.earL.target = this.earBase - hr * 0.55 - this.headRot.v * 0.04;
    this.earR.target = -this.earBase - hr * 0.55 - this.headRot.v * 0.04;
    if (hy < 0) {
      this.earL.target += 10;
      this.earR.target -= 10;
    }
    this.earL.step(dt);
    this.earR.step(dt);

    // queue
    const wagF = this.wagBase > 20 ? 15 : 11;
    const tail = Math.sin(T * wagF) * this.wagAmp.x + (still ? 0 : Math.sin(T * 0.7) * 3);

    const p = this.p;
    const lx = this.lookX.x;
    const ly = this.lookY.x;
    p.root.setAttribute('transform', `translate(${f(this.x)} ${f(this.y + hy)}) translate(${PV.root[0]} ${PV.root[1]}) scale(${f(sx)} ${f(sy)}) translate(${-PV.root[0]} ${-PV.root[1]})`);
    p.body.setAttribute('transform', `translate(60 134) scale(${f(1 + br * 0.008 * bAmp)} ${f(1 + br * 0.016 * bAmp)}) translate(-60 -134)`);
    p.tail.setAttribute('transform', `rotate(${f(tail - 6)} ${PV.tail[0]} ${PV.tail[1]})`);
    p.head.setAttribute('transform', `translate(${f(lx * 1.6)} ${f(this.headY.x - br * 0.7 * bAmp + ly * 0.8)}) rotate(${f(hr + lx * 4)} ${PV.head[0]} ${PV.head[1]})`);
    p.face.setAttribute('transform', `translate(${f(lx * 3)} ${f(ly * 2.2)})`);
    p.eyes.setAttribute('transform', `translate(0 47) scale(1 ${f(eyeS)}) translate(0 -47)`);
    p.earL.setAttribute('transform', `translate(${f(lx * 0.8)} 0) rotate(${f(this.earL.x)} ${PV.earL[0]} ${PV.earL[1]})`);
    p.earR.setAttribute('transform', `translate(${f(lx * 0.8)} 0) rotate(${f(this.earR.x)} ${PV.earR[0]} ${PV.earR[1]})`);
  }
}
