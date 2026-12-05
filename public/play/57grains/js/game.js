/* --------------------------------------------------------------------------
   Gameplay « Chaque grain compte ».
   - Le sachet suit le doigt horizontalement, sans délai (glissé relatif 1:1,
     ou suivi direct à la souris). Le rendu est souple (inclinaison en ressort,
     squash & stretch), mais la position logique est toujours immédiate.
   - Grains : +1 ; grain rare : +3 ; sachet : +5 ; gourmandise rare : +3.
   - Combo : tous les 5 objets attrapés d'affilée, +2 grains offerts.
   - Difficulté progressive, coup de pouce discret si le joueur est en retard.
   -------------------------------------------------------------------------- */
import { interior, lamp, espressoMachine, playerBag, BAG_VB } from './art/scenes.js';
import { barista, BARISTA_VB, DOG_VB } from './art/characters.js';
import { bean, specialBean, miniBag } from './art/objects.js';
import { hl, rectFill, sparkle, smooth } from './art/kit.js';
import { Dog } from './dog.js';
import { Fx } from './fx.js';
import { buildSprites, svgURL } from './sprites.js';
import { audio, buzz } from './audio.js';
import { onFrame, Spring, Seq, clamp, lerp, rand, ease, reduced } from './anim.js';
import { fill } from './settings.js';

const TAU = Math.PI * 2;
const r1 = (n) => Math.round(n * 10) / 10;

export class Game {
  constructor(root, cfg, hooks) {
    this.root = root;
    this.cfg = cfg;
    this.hooks = hooks;
    this.state = 'idle';
    this.items = [];
    this.sprites = null;
    this.firstRun = true;
    this.mount();
    this.bindInput();
    this.ro = new ResizeObserver(() => this.active && this.layout());
    this.ro.observe(root);
  }

  /* ============================ DOM ============================ */
  mount() {
    const c = this.cfg;
    this.root.innerHTML = `
      <svg class="bg" aria-hidden="true"></svg>
      <canvas class="items" aria-hidden="true"></canvas>
      <svg class="gdog" viewBox="${DOG_VB}" aria-hidden="true"></svg>
      <div class="bag" aria-hidden="true"><svg viewBox="${BAG_VB}">${playerBag(c.palette)}</svg></div>
      <canvas class="fxc" aria-hidden="true"></canvas>
      <div class="hud">
        <div class="score" aria-live="polite"><span class="n">0</span><span class="of">/${c.game.target}</span></div>
        <div class="gauge"><svg preserveAspectRatio="none"></svg><div class="lbl">grains récoltés</div></div>
        <div class="timer"><svg viewBox="-13 -14 26 28">${this.clockSVG()}</svg><span class="t">${c.game.duration}</span></div>
      </div>
      <div class="combo"><span class="txt">Combo ×5</span><svg viewBox="0 0 92 8" preserveAspectRatio="none"><path d="M2 5C20 2 40 7 60 4S84 3 90 5"/></svg></div>
      <div class="ready"></div>
      <div class="countdown"><span></span></div>`;
    const $ = (s) => this.root.querySelector(s);
    this.el = {
      bg: $('.bg'),
      items: $('.items'),
      dog: $('.gdog'),
      bag: $('.bag'),
      fxc: $('.fxc'),
      hud: $('.hud'),
      score: $('.score'),
      n: $('.score .n'),
      gauge: $('.gauge svg'),
      timer: $('.timer'),
      t: $('.timer .t'),
      hand: $('.timer [data-part="hand"]'),
      combo: $('.combo'),
      comboTxt: $('.combo .txt'),
      ready: $('.ready'),
      count: $('.countdown span'),
    };
    this.bagParts = {
      fill: this.el.bag.querySelector('[data-part="fill"]'),
      heap: this.el.bag.querySelector('[data-part="heap"]'),
      closed: this.el.bag.querySelector('[data-part="closed"]'),
    };
    this.ictx = this.el.items.getContext('2d');
    this.fx = new Fx(this.el.fxc, c.palette);
    this.dog = new Dog(this.el.dog, { id: 'gdog', manual: true });
    this.bag = { x: 0, vx: 0, lean: new Spring(0, 140, 9), sx: new Spring(1, 330, 12), sy: new Spring(1, 330, 12), smoothV: 0 };
    this.scoreS = new Spring(1, 300, 11);
    this.timerS = new Spring(1, 300, 11);
  }

  clockSVG() {
    return `<path class="k" d="M-9.6 0.6a9.6 9.6 0 1 0 19.2 0a9.6 9.6 0 1 0 -19.2 0" style="stroke:var(--taupe)"/><path class="k" d="M-2 -12.6h4M0 -12.6v3" style="stroke:var(--taupe)"/><g data-part="hand"><path class="k" d="M0 0.6V-5.4" style="stroke:var(--taupe)"/></g><circle cx="0" cy="0.6" r="1.4" style="fill:var(--taupe)"/>`;
  }

  /* ============================ Mise en page ============================ */
  safe() {
    if (!this.probe) {
      this.probe = document.createElement('div');
      this.probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)';
      this.root.appendChild(this.probe);
    }
    const cs = getComputedStyle(this.probe);
    return { top: parseFloat(cs.paddingTop) || 0, bottom: parseFloat(cs.paddingBottom) || 0 };
  }

  async layout() {
    const W = this.root.clientWidth;
    const H = this.root.clientHeight;
    if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const sa = this.safe();
    const u = clamp(Math.min(W / 390, H / 760), 0.8, 1.3);
    const prevW = this.W;
    Object.assign(this, { W, H, dpr, u, sa });
    this.hudH = sa.top + 56;
    this.counterY = Math.round(H - sa.bottom - Math.max(140 * u, H * 0.2));
    // décor
    const it = interior(W, H, this.counterY, this.hudH);
    this.floorY = it.floorY;
    const machine = `<g transform="translate(${r1(it.machine.x)} ${r1(it.machine.y)}) scale(${it.machine.scale.toFixed(3)})">${espressoMachine()}<g data-part="msteam" transform="translate(-46 -84)"></g></g>`;
    const bw = it.barista.w;
    const bar = `<svg x="${r1(it.barista.x)}" y="${r1(it.barista.y)}" width="${r1(bw)}" height="${r1((bw * 92) / 80)}" viewBox="${BARISTA_VB}" overflow="visible">${barista()}</svg>`;
    const lamps = it.lamps.map((l, i) => `<g data-lamp="${i}" transform="translate(${r1(l.x)} ${r1(l.y)})">${lamp(l.cord, l.w)}</g>`).join('');
    this.el.bg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    this.el.bg.innerHTML = `<g class="decor">${it.wall}${it.shelf}<g data-part="vine">${it.vine.svg}</g>${it.pot}${it.backCounter}${machine}${bar}${it.rail}${lamps}</g>${it.counter}`;
    this.vinePivot = it.vine.pivot;
    this.lampEls = Array.from(this.el.bg.querySelectorAll('[data-lamp]')).map((el, i) => ({ el, x: it.lamps[i].x, y: it.lamps[i].y, ph: i * 1.7 }));
    this.vineEl = this.el.bg.querySelector('[data-part="vine"]');
    this.armEl = this.el.bg.querySelector('[data-part="arm"]');
    this.bEyes = this.el.bg.querySelector('[data-part="beyes"]');
    // sachet
    this.bagW = Math.round(98 * u);
    this.bagH = Math.round((this.bagW * 130) / 100);
    this.bagBottom = this.counterY + 4;
    this.mouthY = this.bagBottom - (this.bagW * 106) / 100;
    this.mouthHalf = (this.bagW * 38) / 100;
    Object.assign(this.el.bag.style, { width: this.bagW + 'px', height: this.bagH + 'px' });
    this.bag.x = prevW ? (this.bag.x / prevW) * W : W / 2;
    this.bag.x = clamp(this.bag.x, this.mouthHalf, W - this.mouthHalf);
    // Noisette, assise devant le comptoir
    const dw = Math.round(clamp(104 * u, 86, 130));
    const dh = (dw * 140) / 120;
    this.dogBox = { x: 6, y: Math.min(H - sa.bottom - dh + 6, this.floorY + 14 - dh), w: dw, h: dh };
    Object.assign(this.el.dog.style, { left: this.dogBox.x + 'px', top: this.dogBox.y + 'px', width: dw + 'px', height: dh + 'px' });
    // canvas
    for (const cv of [this.el.items]) {
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      cv.style.width = W + 'px';
      cv.style.height = H + 'px';
    }
    this.fx.resize(W, H, dpr);
    this.drawGauge();
    const key = `${u.toFixed(2)}|${dpr}|${JSON.stringify(this.cfg.palette)}`;
    if (key !== this.spriteKey) {
      this.spriteKey = key;
      this.sprites = await buildSprites(this.cfg.palette, u, dpr);
    }
    this.renderBag();
  }

  drawGauge() {
    const g = this.el.gauge;
    const w = g.clientWidth || 120;
    const h = 30;
    g.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const y = 12;
    const bh = 11;
    this.gaugeW = w - 8;
    g.innerHTML = `
      <path class="ft" d="${rectFill(4, y, w - 8, bh, 5.5)}"/>
      <clipPath id="gclip"><path d="${rectFill(4, y, w - 8, bh, 5.5)}"/></clipPath>
      <g clip-path="url(#gclip)"><g data-part="gfill"><path class="fo" d="${rectFill(4 - w, y, w, bh, 0)}"/>${Array.from({ length: Math.ceil(w / 9) }, (_, i) => `<path class="wl" d="M${4 - w + i * 9} ${y + bh}l7 -${bh}" opacity=".35"/>`).join('')}</g></g>
      <path class="k" d="${rectFill(4, y, w - 8, bh, 5.5)}" style="stroke:var(--taupe)"/>
      <g data-part="gbean"><g transform="translate(0 ${y + bh / 2}) rotate(-25) scale(.62)">${bean(4)}</g></g>`;
    this.gFill = g.querySelector('[data-part="gfill"]');
    this.gBean = g.querySelector('[data-part="gbean"]');
    this.setGauge(this.score ? Math.min(1, this.score / this.cfg.game.target) : 0, true);
  }
  setGauge(frac, instant = false) {
    this.gaugeTarget = frac;
    if (instant || this.gaugeShown === undefined) this.gaugeShown = frac;
  }

  /* ============================ Entrées ============================ */
  bindInput() {
    const root = this.root;
    const pos = (e) => {
      const r = root.getBoundingClientRect();
      return e.clientX - r.left;
    };
    root.addEventListener(
      'pointerdown',
      (e) => {
        if (!this.active) return;
        audio.unlock();
        e.preventDefault();
        try {
          root.setPointerCapture(e.pointerId);
        } catch {}
        this.drag = { id: e.pointerId, px: pos(e), bx: this.bag.x };
        if (this.state === 'ready') this.go();
      },
      { passive: false },
    );
    root.addEventListener(
      'pointermove',
      (e) => {
        if (!this.active || this.state === 'won' || this.state === 'over') return;
        if (this.drag && e.pointerId === this.drag.id) {
          this.moveBag(this.drag.bx + (pos(e) - this.drag.px));
        } else if (e.pointerType === 'mouse' && !this.drag) {
          this.moveBag(pos(e));
        }
      },
      { passive: true },
    );
    const up = (e) => {
      if (this.drag && e.pointerId === this.drag.id) this.drag = null;
    };
    root.addEventListener('pointerup', up);
    root.addEventListener('pointercancel', up);
    // iOS : empêche tout défilement / zoom pendant la partie
    root.addEventListener('touchmove', (e) => this.active && e.preventDefault(), { passive: false });
    root.addEventListener('touchstart', (e) => this.active && e.touches.length > 1 && e.preventDefault(), { passive: false });
    this.keys = { l: false, r: false };
    window.addEventListener('keydown', (e) => {
      if (!this.active) return;
      if (e.key === 'ArrowLeft' || e.key === 'q' || e.key === 'a') this.keys.l = true;
      else if (e.key === 'ArrowRight' || e.key === 'd') this.keys.r = true;
      else if ((e.key === ' ' || e.key === 'Enter') && this.state === 'ready') this.go();
      else if ((e.key === ' ' || e.key === 'Enter') && this.state === 'won') this.winSeq?.skip();
      else return;
      if (this.state === 'ready' && (this.keys.l || this.keys.r)) this.go();
      e.preventDefault();
    });
    window.addEventListener('keyup', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'q' || e.key === 'a') this.keys.l = false;
      if (e.key === 'ArrowRight' || e.key === 'd') this.keys.r = false;
    });
  }
  moveBag(x) {
    this.bag.x = clamp(x, this.mouthHalf * 0.75, this.W - this.mouthHalf * 0.75);
  }

  /* ============================ Cycle d'une partie ============================ */
  async enter() {
    this.active = true;
    await this.layout();
    this.reset();
    this.stopLoop?.();
    this.stopLoop = onFrame((dt) => this.frame(dt));
    this.showReady();
  }
  leave() {
    this.active = false;
    this.stopLoop?.();
    this.stopLoop = null;
    this.drag = null;
    audio.setTempo(1);
  }
  reset() {
    const g = this.cfg.game;
    this.items.length = 0;
    this.fx.clear();
    Object.assign(this, { t: 0, score: 0, streak: 0, comboLevel: 0, bestStreak: 0, caught: 0, missed: 0, spawnAcc: 0.6, lastX: this.W / 2, lastSpawnT: -1, tiltCD: 0, rush: false, lastSec: g.duration, ended: false });
    this.treatAt = Math.random() < 0.45 ? rand(7, g.duration - g.rushAt - 2) : -1;
    this.bag.x = this.W / 2;
    this.bag.sx.set(1);
    this.bag.sy.set(1);
    this.bag.lean.set(0);
    this.bagParts.closed.style.display = 'none';
    this.bagParts.heap.style.display = 'none';
    this.root.classList.remove('rush');
    this.el.n.textContent = '0';
    this.el.t.textContent = g.duration;
    this.el.combo.classList.remove('on');
    this.setGauge(0, true);
    this.dog.setEyes('open');
    this.dog.setTongue(false);
    this.dog.tempo = 1;
    this.el.count.style.opacity = 0;
  }

  showReady() {
    const c = this.cfg;
    const pal = c.palette;
    const lg = c.texts.legend;
    const P = c.game.points;
    if (!this.firstRun) {
      this.el.ready.innerHTML = '';
      this.state = 'ready';
      this.go();
      return;
    }
    this.state = 'ready';
    this.el.ready.style.display = '';
    this.el.ready.innerHTML = `
      <div class="card pop">
        <h3>${c.texts.ready}</h3>
        <p class="howto">${c.texts.howto}</p>
        <div class="legend">
          <div><img alt="" src="${svgURL(bean(1), [-20, -20, 40, 40], 40, pal)}"><b>+${P.bean}</b>${lg.bean}</div>
          <div class="sp"><img alt="" src="${svgURL(specialBean(), [-20, -20, 40, 40], 40, pal)}"><b>+${P.special}</b>${lg.special}</div>
          <div><img alt="" src="${svgURL(miniBag(), [-20, -24, 40, 48], 40, pal)}"><b>+${P.bonus}</b>${lg.bonus}</div>
        </div>
        <svg class="hand" viewBox="-48 -14 96 54">${this.handSVG()}</svg>
        <div class="tap">Touchez pour commencer</div>
      </div>`;
    const card = this.el.ready.querySelector('.card');
    requestAnimationFrame(() => requestAnimationFrame(() => card.classList.add('in')));
    this.handEl = this.el.ready.querySelector('[data-part="finger"]');
  }
  handSVG() {
    const arrow = `<path class="k" d="M-40 -4Q0 -12 40 -4"/><path class="k" d="M-34 -9.4L-41 -4L-34 0.6M34 -9.4L41 -4L34 0.6"/>`;
    const finger = `<g data-part="finger"><path class="kc" d="M-5.4 34V6.4Q-5.4 1.6 0 1.6Q5.4 1.6 5.4 6.4V18Q11 15.6 15.4 18.6Q19 21 18.4 28L17 40H-5Q-11 32 -13.6 27Q-15.4 23 -11.6 22Q-8.4 21.6 -5.4 26"/><path class="s" d="M5.4 22.4V18M11 20.6V17.8"/></g>`;
    return arrow + finger;
  }

  /** Démarrage : la carte s'envole, « Prêts ? Partez ! », les grains arrivent. */
  async go() {
    if (this.state !== 'ready') return;
    this.state = 'go';
    this.firstRun = false;
    const card = this.el.ready.querySelector('.card');
    if (card) {
      card.style.transition = 'transform .35s cubic-bezier(.5,0,.75,0), opacity .3s';
      card.style.transform = 'translateY(-30px) scale(.85)';
      card.style.opacity = '0';
      setTimeout(() => (this.el.ready.style.display = 'none'), 360);
    } else this.el.ready.style.display = 'none';
    audio.pop();
    this.dog.perk(1);
    const s = this.el.count;
    const show = async (txt, d) => {
      s.textContent = txt;
      await new Seq().tween(d, (k) => {
        const a = k < 0.25 ? k / 0.25 : k > 0.8 ? 1 - (k - 0.8) / 0.2 : 1;
        s.style.opacity = a;
        s.style.transform = `scale(${0.7 + ease.outBack(Math.min(1, k * 3)) * 0.3})`;
      }, ease.linear);
    };
    await show(this.cfg.texts.ready, 0.55);
    audio.cup();
    this.state = 'play';
    this.dog.lookAtPlayer();
    show(this.cfg.texts.go, 0.6);
  }

  /* ============================ Boucle ============================ */
  frame(dt) {
    const g = this.cfg.game;
    const playing = this.state === 'play';
    if (this.keys.l || this.keys.r) this.moveBag(this.bag.x + (this.keys.r - this.keys.l) * 560 * this.u * dt);

    if (playing) {
      this.t += dt;
      const left = Math.max(0, g.duration - this.t);
      const sec = Math.ceil(left);
      if (sec !== this.lastSec) {
        this.lastSec = sec;
        this.el.t.textContent = sec;
        if (left <= g.rushAt && left > 0) {
          this.timerS.kick(5);
          audio.tick(sec % 2 === 0);
        }
      }
      if (!this.rush && left <= g.rushAt) {
        this.rush = true;
        this.root.classList.add('rush');
        audio.setTempo(1.6);
        this.dog.tempo = 1.35;
        this.dog.perk(1);
      }
      this.spawn(dt);
      if (left <= 0) this.timeUp();
      if (this.el.hand) this.el.hand.setAttribute('transform', `rotate(${r1((this.t / g.duration) * 360)} 0 0.6)`);
    }
    this.updateItems(dt);
    this.updateBag(dt);
    this.updateAmbient(dt);
    this.dog.update(dt);
    this.fx.update(dt);
    this.drawItems();
    this.fx.draw();
    // HUD
    const s = this.scoreS.step(dt);
    this.el.score.style.transform = `scale(${s.toFixed(3)})`;
    const ts = this.timerS.step(dt);
    this.el.timer.style.transform = `scale(${ts.toFixed(3)})`;
    if (this.gaugeShown !== this.gaugeTarget) {
      this.gaugeShown += (this.gaugeTarget - this.gaugeShown) * Math.min(1, dt * 10);
      if (Math.abs(this.gaugeShown - this.gaugeTarget) < 0.001) this.gaugeShown = this.gaugeTarget;
      this.renderGauge();
      this.renderBag();
    }
    if (this.handEl && this.state === 'ready') this.handEl.setAttribute('transform', `translate(${r1(Math.sin(performance.now() / 380) * 26)} 0)`);
  }

  renderGauge() {
    const k = this.gaugeShown;
    const w = this.gaugeW;
    if (this.gFill) this.gFill.setAttribute('transform', `translate(${r1(k * w)} 0)`);
    if (this.gBean) this.gBean.setAttribute('transform', `translate(${r1(4 + k * w)} 0)`);
  }
  renderBag() {
    const k = this.gaugeShown || 0;
    this.bagParts.fill?.setAttribute('transform', `translate(0 ${r1(34 * (1 - k))})`);
    this.bagParts.heap.style.display = k >= 0.92 ? '' : 'none';
  }

  updateBag(dt) {
    const b = this.bag;
    const prev = b.prevX ?? b.x;
    const v = (b.x - prev) / Math.max(dt, 1e-3);
    b.prevX = b.x;
    b.smoothV += (v - b.smoothV) * Math.min(1, dt * 14);
    b.lean.target = clamp(-b.smoothV * 0.016, -13, 13);
    const lean = b.lean.step(dt);
    const sx = b.sx.step(dt) * (1 + (this.gaugeShown || 0) * 0.035);
    const sy = b.sy.step(dt);
    const x = b.x - this.bagW / 2;
    const y = this.bagBottom - this.bagH * (126 / 130);
    this.el.bag.style.transform = `translate3d(${r1(x)}px, ${r1(y)}px, 0) rotate(${lean.toFixed(2)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
    this.el.bag.style.transformOrigin = `50% ${(126 / 130) * 100}%`;
    // regard de Noisette : objet le plus intéressant, sinon le sachet
    let target = null;
    let best = -1;
    for (const it of this.items) {
      if (it.state !== 'fall') continue;
      const w = (it.kind === 'bean' ? 1 : 3) + it.y / this.H;
      if (w > best) {
        best = w;
        target = it;
      }
    }
    const hx = this.dogBox.x + this.dogBox.w / 2;
    const hy = this.dogBox.y + this.dogBox.h * 0.3;
    const tx = target ? target.x : this.bag.x;
    const ty = target ? target.y : this.mouthY;
    if (this.state === 'play' || this.state === 'won') this.dog.look((tx - hx) / (this.W * 0.55), (ty - hy) / (this.H * 0.45));
  }

  updateAmbient(dt) {
    if (reduced.matches) return;
    const T = performance.now() / 1000;
    const sp = this.rush ? 1.5 : 1;
    for (const l of this.lampEls || []) l.el.setAttribute('transform', `translate(${r1(l.x)} ${r1(l.y)}) rotate(${(Math.sin(T * 0.9 * sp + l.ph) * 1.6).toFixed(2)})`);
    if (this.vineEl) this.vineEl.setAttribute('transform', `rotate(${(Math.sin(T * 1.1 * sp) * 2.2).toFixed(2)} ${r1(this.vinePivot[0])} ${r1(this.vinePivot[1])})`);
    if (this.armEl) {
      // le barista verse le lait toutes les ~5 s (anticipation → geste → retour)
      const c = (T * sp) % 5;
      const a = c < 0.4 ? -4 * ease.inOutSine(c / 0.4) : c < 1.8 ? -4 + 22 * ease.outBack(Math.min(1, (c - 0.4) / 0.5)) : c < 2.4 ? 18 * (1 - ease.inOutSine((c - 1.8) / 0.6)) : 0;
      this.armEl.setAttribute('transform', `rotate(${a.toFixed(1)} 60 58)`);
    }
    if (this.bEyes) this.bEyes.setAttribute('transform', `translate(${clamp((this.bag.x - this.W * 0.48) / 80, -1.4, 1.4).toFixed(2)} 0.3)`);
  }

  /* ============================ Objets ============================ */
  spawn(dt) {
    const g = this.cfg.game;
    const playT = g.duration - g.rushAt;
    const prog = clamp(this.t / playT, 0, 1);
    let rate = lerp(g.spawnRate.start, g.spawnRate.end, ease.inOutSine(prog));
    let fallT = lerp(g.fallTime.start, g.fallTime.end, prog);
    if (this.rush) {
      rate = g.spawnRate.rush;
      fallT = g.fallTime.rush;
    }
    // coup de pouce bienveillant
    const expected = (this.t / g.duration) * g.target;
    const deficit = (expected - this.score) / g.target;
    const boost = g.assist ? clamp((deficit - 0.1) * 2.5, 0, 0.45) : 0;
    this.spawnAcc += dt * rate * (1 + boost * 0.2);
    if (this.treatAt > 0 && this.t >= this.treatAt) {
      this.treatAt = -1;
      this.addItem('treat', fallT * 1.1);
    }
    while (this.spawnAcc >= 1) {
      this.spawnAcc -= 1;
      const r = Math.random();
      const ps = g.mix.special * (1 + boost);
      const pb = g.mix.bonus * (1 + boost);
      const kind = r < pb ? 'bonus' : r < pb + ps ? 'special' : 'bean';
      this.addItem(kind, fallT * (kind === 'bonus' ? 1.12 : 1));
    }
  }

  addItem(kind, T) {
    const u = this.u;
    const m = 26 * u;
    const gap = this.lastSpawnT >= 0 ? this.t - this.lastSpawnT : 1;
    const maxJump = 100 * u + 700 * u * gap;
    let x = 0;
    for (let i = 0; i < 8; i++) {
      x = rand(m, this.W - m);
      const d = Math.abs(x - this.lastX);
      if (d >= 34 * u && d <= maxJump) break;
    }
    this.lastX = x;
    this.lastSpawnT = this.t;
    const y0 = this.hudH - 40 * u;
    const spr = kind === 'bean' ? this.sprites['bean' + ((Math.random() * 3) | 0)] : this.sprites[kind === 'treat' ? ['cookie', 'brownie', 'scone'][(Math.random() * 3) | 0] : kind];
    this.items.push({
      kind,
      spr,
      back: kind === 'bean' ? this.sprites['back' + ((Math.random() * 2) | 0)] : null,
      bx: x,
      x,
      y: y0,
      y0,
      D: this.mouthY - y0,
      T,
      t: 0,
      rot: rand(0, TAU),
      vr: rand(1.4, 3.6) * (Math.random() < 0.5 ? -1 : 1) * (kind === 'bonus' ? 0.25 : kind === 'treat' ? 0.5 : 1),
      flip: rand(0, TAU),
      vflip: kind === 'bean' ? rand(2.5, 5.5) : 0,
      sway: kind === 'bonus' ? 10 * u : kind === 'treat' ? 5 * u : 0,
      swf: rand(2.2, 3.2),
      r: (kind === 'bean' ? 11 : 14) * u,
      state: 'fall',
    });
  }

  updateItems(dt) {
    const g = this.cfg.game;
    const L = this.items;
    for (let i = L.length - 1; i >= 0; i--) {
      const it = L[i];
      it.t += dt;
      if (it.state === 'fall') {
        const p = it.t / it.T;
        it.y = it.y0 + it.D * (0.42 * p + 0.58 * p * p);
        it.x = it.bx + Math.sin(it.t * it.swf + it.flip) * it.sway;
        it.rot += it.vr * dt;
        it.flip += it.vflip * dt;
        // apparition : l'objet « tombe du plafond » avec un petit rebond d'échelle
        it.scale = it.t < 0.22 ? ease.outBack(it.t / 0.22) : 1;
        if (this.state === 'play' || this.state === 'go') {
          const dx = Math.abs(it.x - this.bag.x);
          const inBand = it.y >= this.mouthY - 8 * this.u && it.y <= this.mouthY + 20 * this.u;
          if (inBand && dx <= this.mouthHalf + it.r * 0.3) {
            this.catch(it);
            continue;
          }
        }
        if (it.y >= this.counterY - it.r * 0.5) {
          it.state = 'miss';
          it.vy = -rand(150, 220) * this.u;
          it.vx = rand(-70, 70) * this.u;
          it.mt = 0;
          this.onMiss(it);
        }
      } else if (it.state === 'miss') {
        it.mt += dt;
        it.vy += 900 * this.u * dt;
        it.x += it.vx * dt;
        it.y += it.vy * dt;
        it.rot += it.vr * dt * 1.6;
        if (it.y > this.counterY - it.r * 0.4 && it.vy > 0 && it.mt > 0.1) {
          it.y = this.counterY - it.r * 0.4;
          it.vy *= -0.32;
          it.vx *= 0.6;
        }
        if (it.mt > 0.7) L.splice(i, 1);
      } else if (it.state === 'caught') {
        it.ct += dt;
        const k = Math.min(1, it.ct / 0.2);
        // petit rebond puis plongée dans le sachet
        it.x = lerp(it.cx, this.bag.x + it.off, ease.outCubic(k));
        it.y = it.cy - Math.sin(k * Math.PI) * 10 * this.u + (this.mouthY + 12 * this.u - it.cy) * ease.inCubic(k);
        it.scale = 1 - 0.45 * k;
        it.rot += it.vr * dt * 2;
        if (k >= 1) L.splice(i, 1);
      } else if (it.state === 'orbit') {
        it.ot += dt;
        const k = clamp((it.ot - it.delay) / 0.62, 0, 1);
        const e = ease.inOutCubic(k);
        const cx = this.bag.x;
        const cy = this.mouthY - 26 * this.u;
        const rad = it.or * (1 - e);
        const ang = it.oa + e * TAU * 1.25;
        it.x = lerp(it.sx, cx + Math.cos(ang) * rad, Math.min(1, k * 2.5));
        it.y = lerp(it.sy, cy + Math.sin(ang) * rad * 0.6 + e * 26 * this.u, Math.min(1, k * 2.5));
        it.scale = 1 - 0.4 * e;
        it.rot += dt * 8;
        if (k >= 1) {
          L.splice(i, 1);
          audio.grain(8);
          this.bag.sy.kick(-1.5);
          this.fx.catchBurst(this.bag.x, this.mouthY, 'bean', 0.5);
        }
      }
    }
  }

  catch(it) {
    const g = this.cfg.game;
    const P = g.points;
    it.state = 'caught';
    it.ct = 0;
    it.cx = it.x;
    it.cy = it.y;
    it.off = clamp(it.x - this.bag.x, -this.mouthHalf * 0.5, this.mouthHalf * 0.5);
    this.caught++;
    this.streak++;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    const pts = P[it.kind] ?? 1;
    let bonus = 0;
    if (this.streak % g.comboEvery === 0) {
      bonus = g.comboBonus;
      this.comboLevel++;
    }
    this.score += pts + bonus;
    // retours visuels
    const step = Math.min(12, this.streak - 1);
    this.fx.catchBurst(this.bag.x, this.mouthY - 4, it.kind === 'bean' ? 'bean' : 'special', it.kind === 'bonus' ? 1.4 : 1);
    this.fx.text(this.bag.x + it.off, this.mouthY - 30 * this.u, `+${pts}`, it.kind !== 'bean', it.kind === 'special' ? 'accent' : 'taupe');
    this.bag.sx.kick(it.kind === 'bean' ? 2.2 : 3.4);
    this.bag.sy.kick(it.kind === 'bean' ? -3.2 : -5);
    this.scoreS.kick(it.kind === 'bean' ? 3 : 5);
    this.setGauge(Math.min(1, this.score / g.target));
    this.el.n.textContent = Math.min(this.score, 999);
    if (it.kind === 'bean') audio.grain(step);
    else if (it.kind === 'special') {
      audio.special(step);
      this.dog.perk(0.8);
      this.dog.wag(0.8);
    } else if (it.kind === 'bonus') {
      audio.bonus();
      this.dog.perk(1);
      this.dog.wag(1.2);
    } else if (it.kind === 'treat') {
      audio.treat();
      this.dog.happy(2.2);
      this.dog.hop(2, 14);
      this.fx.text(this.dogBox.x + this.dogBox.w * 0.75, this.dogBox.y, 'Miam !', true, 'accent');
    }
    buzz(it.kind === 'bean' ? 6 : 14);
    if (this.streak >= g.comboEvery) {
      this.el.comboTxt.textContent = `Combo ×${this.streak}`;
      this.el.combo.classList.add('on');
    }
    if (bonus) {
      setTimeout(() => {
        audio.combo(this.comboLevel);
        this.fx.text(this.bag.x, this.mouthY - 64 * this.u, `Combo ! +${bonus}`, true, 'accent');
        // petites illustrations autour du score
        const r = this.el.score.getBoundingClientRect();
        const rr = this.root.getBoundingClientRect();
        this.fx.celebrate(r.left - rr.left + r.width * 0.6, r.top - rr.top + r.height * 0.5, 0.35, 8);
      }, 70);
      this.dog.happy(1.2);
      this.dog.hop(1, 12);
      buzz([12, 40, 18]);
    }
    if (this.score >= g.target) this.win();
  }

  onMiss(it) {
    this.fx.missPuff(it.x, this.counterY);
    if (it.kind === 'treat') return;
    this.missed++;
    audio.miss();
    if (this.streak >= this.cfg.game.comboEvery) this.fx.text(it.x, this.counterY - 26 * this.u, 'oups', false);
    this.streak = 0;
    this.el.combo.classList.remove('on');
    const now = this.t;
    if (now - this.tiltCD > 2.2 && this.state === 'play') {
      this.tiltCD = now;
      this.dog.tilt(1.1, Math.random() < 0.5 ? 14 : -14);
    }
  }

  drawItems() {
    const ctx = this.ictx;
    const dpr = this.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.el.items.width, this.el.items.height);
    for (const it of this.items) {
      const s = it.spr;
      if (!s) continue;
      let alpha = 1;
      if (it.state === 'miss') alpha = clamp(1 - (it.mt - 0.35) / 0.35, 0, 1);
      ctx.globalAlpha = alpha;
      const sc = it.scale ?? 1;
      const cos = Math.cos(it.rot);
      const sin = Math.sin(it.rot);
      let fx = 1;
      let img = s;
      if (it.vflip) {
        const c = Math.cos(it.flip);
        fx = 0.5 + 0.5 * Math.abs(c);
        if (c < 0 && it.back) img = it.back;
      }
      ctx.setTransform(cos * sc * fx * dpr, sin * sc * fx * dpr, -sin * sc * dpr, cos * sc * dpr, it.x * dpr, it.y * dpr);
      ctx.drawImage(img.img, -img.w / 2, -img.h / 2, img.w, img.h);
      // scintillement discret autour des grains rares
      if (it.kind === 'special' && it.state === 'fall' && Math.random() < 0.12) this.fx.sparkleAround(it.x, it.y, 16 * this.u);
    }
    ctx.globalAlpha = 1;
  }

  /* ============================ Fins de partie ============================ */
  async win() {
    if (this.ended) return;
    this.ended = true;
    this.state = 'won';
    this.drag = null;
    const stats = this.stats(true);
    this.el.combo.classList.remove('on');
    const seq = (this.winSeq = new Seq());
    const skip = () => seq.skip();
    this.root.addEventListener('pointerdown', skip, { once: true });
    // 1. les derniers grains tournent autour du sachet
    let d = 0;
    for (const it of this.items) {
      if (it.state !== 'fall') continue;
      Object.assign(it, { state: 'orbit', ot: 0, delay: d, sx: it.x, sy: it.y, or: 46 * this.u, oa: Math.atan2(it.y - this.mouthY, it.x - this.bag.x) });
      d += 0.06;
    }
    audio.validate();
    buzz([20, 50, 30]);
    this.dog.celebrate();
    this.fx.celebrate(this.bag.x, this.mouthY - 10, 0.8);
    this.scoreS.kick(8);
    // 2. le sachet se remplit entièrement
    this.setGauge(1);
    await seq.wait(0.75);
    this.items = this.items.filter((i) => i.state !== 'orbit');
    this.gaugeShown = 1;
    this.renderBag();
    this.renderGauge();
    // 3. il se referme, pastille « 57 »
    audio.paper(1.1);
    this.bag.sy.kick(-7);
    this.bag.sx.kick(5);
    this.bagParts.heap.style.display = 'none';
    this.bagParts.closed.style.display = '';
    await seq.wait(0.22);
    audio.stamp();
    this.fx.celebrate(this.bag.x, this.mouthY - 20, 1.15, 26);
    this.dog.hop(2, 20);
    await seq.wait(1.25);
    this.root.removeEventListener('pointerdown', skip);
    this.hooks.onWin(stats);
  }

  async timeUp() {
    if (this.ended) return;
    this.ended = true;
    this.state = 'over';
    this.drag = null;
    const stats = this.stats(false);
    this.el.t.textContent = '0';
    this.root.classList.remove('rush');
    this.el.combo.classList.remove('on');
    audio.setTempo(1);
    this.dog.tempo = 1;
    this.dog.tilt(2.4, 16);
    this.dog.look((this.bag.x - this.dogBox.x) / this.W, 0.4);
    for (const it of this.items) if (it.state === 'fall') Object.assign(it, { state: 'miss', vy: -60, vx: 0, mt: 0.3 });
    const s = this.el.count;
    s.textContent = 'Le temps est écoulé';
    s.style.fontSize = '30px';
    await new Seq().tween(1.1, (k) => {
      s.style.opacity = k < 0.2 ? k / 0.2 : k > 0.8 ? 1 - (k - 0.8) / 0.2 : 1;
      s.style.transform = `scale(${(0.85 + ease.outBack(Math.min(1, k * 3)) * 0.15).toFixed(3)})`;
    }, ease.linear);
    s.style.fontSize = '';
    this.hooks.onFail(stats);
  }

  stats(won) {
    return { won, score: this.score, target: this.cfg.game.target, time: this.t, caught: this.caught, missed: this.missed, bestStreak: this.bestStreak, fill: Math.min(1, this.score / this.cfg.game.target) };
  }
}
