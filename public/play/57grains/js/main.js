/* --------------------------------------------------------------------------
   « Chaque grain compte » — orchestration des écrans.
   Accueil (intro dessinée + monde vivant) → partie → victoire / échec.
   -------------------------------------------------------------------------- */
import { loadConfig, applyPalette, logoHTML, esc, fill, prefs, savePrefs } from './settings.js';
import { defs, sparkle, circle, hl, smooth, P } from './art/kit.js';
import { storefront, FRONT_VB, espressoMachine, playerBag, BAG_VB } from './art/scenes.js';
import { pigeon, DOG_VB } from './art/characters.js';
import { cappuccino, cookie, brownie, scone, steam, leaf, bean } from './art/objects.js';
import { Dog } from './dog.js';
import { Fx } from './fx.js';
import { Game } from './game.js';
import { ticketPDF, savePDF } from './ticket-pdf.js';
import { audio, buzz } from './audio.js';
import { onFrame, Seq, ease, rand, pick, clamp, reduced, tween } from './anim.js';

const cfg = loadConfig();
applyPalette(cfg.palette);
const params = new URLSearchParams(location.search);
const LW = 1.6;

const sheet = document.getElementById('sheet');
document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${defs(cfg.palette)}</svg>`);
document.title = `${cfg.texts.title.replace(/\.$/, '')} — ${cfg.brand.name} (prototype)`;

/* ---------- son ---------- */
const pref = prefs();
audio.enabled = cfg.sound.enabled && pref.sound !== false;
audio.ambienceWanted = cfg.sound.ambience;
audio.volume = cfg.sound.volume ?? 0.85;
const unlock = () => audio.unlock();
window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
window.addEventListener('keydown', unlock, { capture: true });
document.addEventListener('visibilitychange', () => {
  if (!audio.ctx) return;
  if (document.hidden) audio.ctx.suspend();
  else if (audio.enabled) audio.ctx.resume();
});

function soundIcon(on) {
  return `<svg viewBox="-14 -14 28 28" aria-hidden="true"><path class="k" style="stroke:var(--taupe)" d="M-10 -3.4H-5.6L0.4 -9V9L-5.6 3.4H-10Z"/>${
    on
      ? `<path class="k" style="stroke:var(--taupe)" d="M4.4 -4.2Q7 0 4.4 4.2M7.8 -7.6Q12.6 0 7.8 7.6"/>`
      : `<path class="k" style="stroke:var(--taupe)" d="M5 -4L12 4M12 -4L5 4"/>`
  }</svg>`;
}
function bindSound(btn) {
  const paint = () => {
    btn.innerHTML = soundIcon(audio.enabled);
    btn.setAttribute('aria-label', audio.enabled ? 'Couper le son' : 'Activer le son');
    btn.setAttribute('aria-pressed', String(!audio.enabled));
  };
  paint();
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    audio.unlock();
    audio.setEnabled(!audio.enabled);
    savePrefs({ sound: audio.enabled });
    paint();
    audio.pop();
  });
}

/* Le trait suit l'échelle : pendant les tracés animés on passe en unités locales. */
function localStroke(path, px = LW) {
  const m = path.getScreenCTM();
  const s = m ? Math.hypot(m.a, m.b) || 1 : 1;
  const isDetail = path.classList.contains('s');
  path.style.vectorEffect = 'none';
  path.style.strokeWidth = ((isDetail ? 1.1 : px) / s).toFixed(3) + 'px';
  return path.getTotalLength ? path.getTotalLength() : 100;
}
function resetStroke(path) {
  path.style.vectorEffect = '';
  path.style.strokeWidth = '';
  path.style.strokeDasharray = '';
  path.style.strokeDashoffset = '';
  path.style.fillOpacity = '';
}

/* ==========================================================================
   ÉCRANS
   ========================================================================== */
const screens = {};
for (const id of ['home', 'game', 'win', 'fail']) {
  const s = document.createElement('section');
  s.className = `screen ${id}${id === 'win' || id === 'fail' ? ' end' : ''}`;
  s.id = id;
  sheet.appendChild(s);
  screens[id] = s;
}
sheet.insertAdjacentHTML(
  'beforeend',
  `<div class="wipe" aria-hidden="true"><svg class="t" viewBox="0 0 400 62" preserveAspectRatio="none">${wipeEdge()}</svg><div class="pg"><div class="mark">${logoHTML(cfg)}</div></div><svg class="b" viewBox="0 0 400 62" preserveAspectRatio="none">${wipeEdge()}</svg></div><div class="paper-tex" aria-hidden="true"></div>`,
);
function wipeEdge() {
  const pts = [];
  for (let x = -10; x <= 410; x += 40) pts.push([x, 30 + Math.sin(x * 0.05) * 9 + (x % 80 ? 5 : -4)]);
  const d = smooth(pts);
  return `<path class="fill" d="${d}L410 64L-10 64Z"/><path class="edge" d="${d}"/>`;
}
const wipe = sheet.querySelector('.wipe');
let current = null;
let busy = false;

async function go(id, prep) {
  if (busy) return;
  busy = true;
  const next = screens[id];
  if (!current || reduced.matches) {
    if (current) leave(current.id);
    prep?.();
    show(next);
    busy = false;
    return enter(id);
  }
  audio.whoosh();
  await tween(0.46, (k) => (wipe.style.transform = `translateY(${(110 - 110 * k).toFixed(2)}%)`), ease.inOutCubic);
  leave(current.id);
  prep?.();
  show(next);
  const p = enter(id);
  await new Promise((r) => setTimeout(r, 90));
  await tween(0.5, (k) => (wipe.style.transform = `translateY(${(-110 * k).toFixed(2)}%)`), ease.inOutCubic);
  wipe.style.transform = 'translateY(110%)';
  busy = false;
  return p;
}
function show(el) {
  for (const s of Object.values(screens)) s.classList.toggle('on', s === el);
  current = el;
}
function enter(id) {
  if (id === 'home') return home.enter();
  if (id === 'game') return game.enter();
  if (id === 'win') return win.enter();
  if (id === 'fail') return fail.enter();
}
function leave(id) {
  if (id === 'home') home.leave();
  if (id === 'game') game.leave();
  if (id === 'win') win.leave();
  if (id === 'fail') fail.leave();
}

/* ==========================================================================
   ACCUEIL
   ========================================================================== */
const home = (() => {
  const el = screens.home;
  const b = cfg.brand;
  const t = cfg.texts;
  const sub = [fill('{target} grains.', cfg), fill('{duration} secondes.', cfg), t.subtitle[2]];
  const words = t.title.split(' ');
  const sf = storefront();
  el.innerHTML = `
    <div class="home-top">
      <button class="icon-btn sound" type="button"></button>
      <div class="handle reveal">${esc(b.instagram)}</div>
    </div>
    <h1 class="home-title">${words.map((w) => `<span class="w reveal">${esc(w)}</span>`).join(' ')}</h1>
    <div class="home-cols reveal"><p>${b.tagline.map(esc).join('<br>')}</p><p>${sub.map(esc).join('<br>')}</p></div>
    <div class="home-art">
      <svg class="front" viewBox="10 16 340 266" role="img" aria-label="La devanture du café, avec Noisette le petit chien assis devant">
        ${sf.ground}${sf.cornice}${sf.pillars}${sf.door}${sf.window}${sf.riser}${sf.plant}
        <g data-part="leaves"></g>
        ${sf.bench}
        <g data-part="zzz"></g>
        <svg class="hdog" x="141" y="167" width="72" height="84" viewBox="${DOG_VB}" overflow="visible"></svg>
        <g data-part="pigeonWrap" style="display:none"><svg class="pig" x="0" y="234" width="30" height="23.2" viewBox="0 0 44 34" overflow="visible">${pigeon()}</svg></g>
      </svg>
      <div class="hint" style="left:44%;top:46%"></div>
    </div>
    <div class="home-logo">${logoHTML(cfg)}</div>
    <div class="home-cta"><button class="cta pop" type="button">${esc(t.play)}<svg viewBox="0 0 20 20"><path d="M3 10.4Q10 9.4 16.4 10M11.6 5.4L16.8 10.2L11.8 14.8"/></svg></button></div>
    <div class="home-foot"><span>${esc(b.addressLine)}</span><span>${esc(t.prototype)}</span></div>
    <button class="skip" type="button" style="display:none">Passer</button>`;
  bindSound(el.querySelector('.sound'));
  const svg = el.querySelector('.front');
  const q = (n) => svg.querySelector(`[data-part="${n}"]`);
  const dog = new Dog(svg.querySelector('.hdog'), { id: 'hdog', manual: true });
  const cta = el.querySelector('.cta');
  const hint = el.querySelector('.hint');
  const skipBtn = el.querySelector('.skip');
  // logo : lettres animables
  const logoWord = el.querySelector('.home-logo .logo > span');
  if (logoWord) logoWord.innerHTML = [...logoWord.textContent].map((c) => `<span class="ch">${esc(c)}</span>`).join('');
  const sup = el.querySelector('.home-logo sup');
  const chars = [...el.querySelectorAll('.home-logo .ch')];

  let stop = null;
  let introDone = false;
  let seq = null;
  let idle = 0;
  const parts = {
    lampA: q('lampA'),
    lampB: q('lampB'),
    foliage: q('foliage'),
    doorR: q('doorR'),
    arm: q('arm'),
    sip: q('sip'),
    paper: q('paper'),
    steam: [...q('steamHome').querySelectorAll('path')],
    zzz: q('zzz'),
    leaves: q('leaves'),
    pig: q('pigeonWrap'),
  };
  const ev = { door: rand(6, 10), pigeon: rand(9, 16), leaf: rand(3, 6), heart: false, sleepAt: 13 };

  cta.addEventListener('click', () => {
    audio.unlock();
    audio.pop();
    buzz(10);
    go('game');
  });
  skipBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    seq?.skip();
  });
  // toucher l'écran pendant l'intro = passer
  el.addEventListener('pointerdown', (e) => {
    idle = 0;
    if (!introDone && !e.target.closest('.sound')) seq?.skip();
  });
  // toucher Noisette
  svg.querySelector('.hdog').addEventListener('pointerdown', (e) => {
    if (!introDone) return;
    e.stopPropagation();
    idle = 0;
    if (dog.sleeping) {
      dog.wake();
      parts.zzz.innerHTML = '';
      say('Wouf ? Je ne dormais pas.');
    } else {
      dog.happy(1.2);
      dog.hop(1, 14);
      say(pick(['Wouf !', 'Un grain pour moi ?', 'On joue ?']));
    }
    audio.yip();
  });
  // toucher la tasse : la vapeur dessine un cœur
  q('cup').addEventListener('pointerdown', (e) => {
    if (!introDone) return;
    e.stopPropagation();
    audio.cup();
    ev.heart = 1.6;
  });
  function say(txt) {
    hint.textContent = txt;
    hint.classList.add('on');
    clearTimeout(say.t);
    say.t = setTimeout(() => hint.classList.remove('on'), 1500);
  }

  /* ----- intro « affiche qui se dessine » ----- */
  async function intro(instant = false) {
    introDone = false;
    seq = new Seq();
    if (instant) seq.skip();
    skipBtn.style.display = '';
    const groups = [...svg.querySelectorAll('[data-draw]')].sort((a, b) => a.dataset.draw - b.dataset.draw);
    const prepared = groups.map((g) => {
      g.classList.add('drawing');
      const paths = [...g.querySelectorAll('path')];
      return paths.map((p) => {
        const len = localStroke(p) + 2;
        p.style.strokeDasharray = `${len} ${len}`;
        p.style.strokeDashoffset = len;
        p.style.fillOpacity = 0;
        return { p, len };
      });
    });
    const texts = svg.querySelectorAll('text');
    texts.forEach((x) => (x.style.opacity = 0));
    dog.x = 200;
    dog.setEyes('open');
    chars.forEach((c) => {
      c.style.opacity = 0;
      c.style.transform = 'translateY(40%)';
    });
    if (sup) sup.style.opacity = 0;
    const fin = (list) =>
      list.forEach(({ p }) => {
        p.style.fillOpacity = '';
        setTimeout(() => resetStroke(p), 520);
      });
    const draws = prepared.map((list, i) =>
      seq.wait(i * 0.11).then(() =>
        seq
          .tween(0.62, (k) => list.forEach(({ p, len }) => (p.style.strokeDashoffset = (len * (1 - k)).toFixed(1)), ease.inOutCubic))
          .then(() => fin(list)),
      ),
    );
    const lamps = seq.wait(0.75).then(() => {
      texts.forEach((x) => (x.style.opacity = ''));
      return seq.tween(1, (k) => {
        const a = (1 - k) * 18 * Math.cos(k * 9);
        parts.lampA.setAttribute('transform', `translate(196 62) rotate(${a.toFixed(2)})`);
        parts.lampB.setAttribute('transform', `translate(262 62) rotate(${(-a * 0.8).toFixed(2)})`);
      }, ease.linear);
    });
    // Noisette arrive en sautillant et s'assoit
    const dogIn = seq.wait(1.0).then(() =>
      seq.tween(0.75, (k) => {
        dog.x = 200 * (1 - k);
        dog.y = -Math.abs(Math.sin(k * Math.PI * 3)) * 16 * (1 - k * 0.6);
      }, ease.outQuad).then(() => {
        dog.x = 0;
        dog.y = 0;
        dog.sx.kick(1.4);
        dog.sy.kick(-2.2);
        dog.perk(1);
        dog.lookAtPlayer();
      }),
    );
    // logo, titre, colonnes, bouton
    const logo = seq.wait(1.45).then(() => {
      if (sup) {
        sup.style.transition = 'opacity .3s, transform .6s var(--ease-back)';
        sup.style.opacity = 1;
      }
      return Promise.all(
        chars.map((c, i) =>
          seq.wait(i * 0.05).then(() =>
            seq.tween(0.55, (k) => {
              c.style.opacity = Math.min(1, k * 3);
              c.style.transform = `translateY(${((1 - k) * 40).toFixed(1)}%)`;
            }, ease.outBack),
          ),
        ),
      );
    });
    const titles = seq.wait(1.75).then(() => {
      [...el.querySelectorAll('.reveal')].forEach((r, i) => setTimeout(() => r.classList.add('in'), seq.done ? 0 : i * 90));
    });
    const ctaIn = seq.wait(2.45).then(() => {
      cta.classList.add('in');
      audio.pop();
    });
    await Promise.all([...draws, lamps, dogIn, logo, titles, ctaIn]);
    // états finaux garantis (passage de l'intro)
    prepared.flat().forEach(({ p }) => resetStroke(p));
    groups.forEach((g) => g.classList.remove('drawing'));
    el.querySelectorAll('.reveal').forEach((r) => r.classList.add('in'));
    chars.forEach((c) => {
      c.style.opacity = '';
      c.style.transform = '';
    });
    if (sup) sup.style.opacity = '';
    cta.classList.add('in');
    dog.x = 0;
    dog.y = 0;
    skipBtn.style.display = 'none';
    introDone = true;
    prepSteam();
  }

  /* ----- vapeur : volutes qui se dessinent et s'effacent ----- */
  let steamPrepared = false;
  function prepSteam() {
    if (steamPrepared) return;
    steamPrepared = true;
    parts.steam.forEach((p) => {
      p.dataset.len = localStroke(p);
    });
  }
  const heartPath = 'M0 -4C-6 -12 -14 -6 -9 2C-6 6 -2 9 0 12C2 9 6 6 9 2C14 -6 6 -12 0 -4Z';
  let heartEl = null;

  /* ----- monde vivant ----- */
  function tick(dt) {
    const T = performance.now() / 1000;
    dog.update(dt);
    if (!introDone || reduced.matches) return;
    idle += dt;
    // suspensions et feuillage, désynchronisés
    parts.lampA.setAttribute('transform', `translate(196 62) rotate(${(Math.sin(T * 0.8) * 1.4).toFixed(2)})`);
    parts.lampB.setAttribute('transform', `translate(262 62) rotate(${(Math.sin(T * 0.63 + 2) * 1.6).toFixed(2)})`);
    parts.foliage.setAttribute('transform', `rotate(${(Math.sin(T * 1.05) * 1.5 + Math.sin(T * 2.3) * 0.4).toFixed(2)} 13 222)`);
    // barista : prépare une tasse (le geste revient toutes les 6 s)
    const c = T % 6;
    const a = c < 0.5 ? -5 * ease.inOutSine(c / 0.5) : c < 2.2 ? -5 + 26 * ease.outBack(Math.min(1, (c - 0.5) / 0.55)) : c < 2.9 ? 21 * (1 - ease.inOutSine((c - 2.2) / 0.7)) : 0;
    parts.arm?.setAttribute('transform', `rotate(${a.toFixed(1)} 60 58)`);
    const s = (T + 2.4) % 7.4;
    const sp = s < 0.6 ? ease.inOutSine(s / 0.6) : s < 2 ? 1 : s < 2.6 ? 1 - ease.inOutSine((s - 2) / 0.6) : 0;
    parts.sip?.setAttribute('transform', `translate(${(-sp * 3).toFixed(2)} ${(-sp * 9).toFixed(2)}) rotate(${(-sp * 18).toFixed(1)} 35 26)`);
    const pp = (T + 1) % 9;
    parts.paper?.setAttribute('transform', `rotate(${(pp < 0.4 ? Math.sin((pp / 0.4) * Math.PI) * -6 : 0).toFixed(2)} 24 46)`);
    // vapeur
    if (steamPrepared) {
      parts.steam.forEach((p, i) => {
        const len = +p.dataset.len;
        const seg = len * 0.5;
        const ph = ((T * 0.42 + i * 0.33) % 1 + 1) % 1;
        p.style.strokeDasharray = `${seg.toFixed(1)} ${(len + seg).toFixed(1)}`;
        p.style.strokeDashoffset = (seg - (len + seg) * ph).toFixed(1);
        p.style.opacity = (ev.heart ? 0 : Math.sin(ph * Math.PI) * 0.95).toFixed(2);
      });
    }
    if (ev.heart) {
      ev.heart -= dt;
      if (!heartEl) {
        heartEl = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        heartEl.setAttribute('class', 'k');
        heartEl.setAttribute('d', heartPath);
        q('steamHome').appendChild(heartEl);
      }
      const k = 1 - ev.heart / 1.6;
      heartEl.setAttribute('transform', `translate(0 ${(-10 - k * 14).toFixed(1)}) scale(${(0.4 + ease.outBack(Math.min(1, k * 2.5)) * 0.5).toFixed(3)})`);
      heartEl.style.opacity = k > 0.7 ? ((1 - k) / 0.3).toFixed(2) : '1';
      if (ev.heart <= 0) {
        ev.heart = false;
        heartEl.remove();
        heartEl = null;
      }
    }
    // Noisette s'endort si personne ne joue
    if (!dog.sleeping && idle > ev.sleepAt && !dog.hops.length) {
      dog.sleep();
      startZ();
    }
    if (dog.sleeping) zzz(dt);
    // la porte s'ouvre délicatement (clochette)
    ev.door -= dt;
    if (ev.door <= 0) {
      ev.door = rand(14, 24);
      openDoor();
    }
    ev.pigeon -= dt;
    if (ev.pigeon <= 0) {
      ev.pigeon = rand(20, 34);
      walkPigeon();
    }
    ev.leaf -= dt;
    if (ev.leaf <= 0) {
      ev.leaf = rand(5, 11);
      driftLeaf();
    }
  }

  async function openDoor() {
    audio.bell();
    if (!dog.sleeping) {
      dog.perk(1);
      dog.look(-0.9, -0.2);
      setTimeout(() => dog.lookAtPlayer(), 1600);
    }
    const set = (k) => parts.doorR.setAttribute('transform', `translate(116 0) scale(${(1 - 0.3 * k).toFixed(3)} 1) translate(-116 0)`);
    await tween(0.7, set, ease.inOutCubic);
    await new Promise((r) => setTimeout(r, 1100));
    await tween(0.6, (k) => set(1 - k), ease.outBackSoft);
  }

  let pigBusy = false;
  async function walkPigeon() {
    if (pigBusy) return;
    pigBusy = true;
    const wrap = parts.pig;
    const pig = wrap.querySelector('svg');
    const head = pig.querySelector('[data-part="phead"]');
    const legA = pig.querySelector('[data-part="legA"]');
    const legB = pig.querySelector('[data-part="legB"]');
    const ltr = Math.random() < 0.5;
    wrap.style.display = '';
    const x0 = ltr ? -40 : 380;
    const x1 = ltr ? 380 : -40;
    const dur = 7;
    await tween(dur, (k, raw) => {
      const x = x0 + (x1 - x0) * raw;
      const y = 236 + raw * 4;
      const step = Math.sin(raw * dur * 12);
      const flip = ltr ? '' : ` translate(${30} 0) scale(-1 1)`;
      pig.setAttribute('x', 0);
      wrap.setAttribute('transform', `translate(${x.toFixed(1)} ${(y - 234 - Math.abs(step) * 0.8).toFixed(1)})${flip}`);
      head.setAttribute('transform', `translate(${(Math.max(0, step) * 2.6).toFixed(2)} 0)`);
      legA.setAttribute('transform', `rotate(${(step * 14).toFixed(1)} 18 27)`);
      legB.setAttribute('transform', `rotate(${(-step * 14).toFixed(1)} 23 27)`);
      if (!dog.sleeping) dog.look(clamp((x - 177) / 160, -1, 1), 0.4);
    }, ease.linear);
    wrap.style.display = 'none';
    if (!dog.sleeping) dog.lookAtPlayer();
    pigBusy = false;
  }

  function driftLeaf() {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.innerHTML = leaf(9, 'kp');
    parts.leaves.appendChild(g);
    const y0 = rand(70, 150);
    const dir = Math.random() < 0.5 ? 1 : -1;
    const x0 = dir > 0 ? -20 : 380;
    tween(rand(6, 9), (k, raw) => {
      const x = x0 + dir * raw * 400;
      const y = y0 + raw * 80 + Math.sin(raw * 12) * 9;
      g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(Math.sin(raw * 12 + 1) * 50 + raw * 200 * dir).toFixed(1)})`);
    }, ease.linear).then(() => g.remove());
  }

  // « z z z » au-dessus de Noisette endormie
  let zT = 0;
  function startZ() {
    zT = 0;
  }
  function zzz(dt) {
    zT -= dt;
    if (zT <= 0) {
      zT = 1.1;
      const z = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      z.textContent = 'z';
      z.setAttribute('class', 'zz');
      z.style.font = '800 11px Outfit, sans-serif';
      z.style.fill = 'var(--taupe)';
      parts.zzz.appendChild(z);
      tween(2.2, (k) => {
        z.setAttribute('transform', `translate(${(196 + Math.sin(k * 6) * 4 + k * 10).toFixed(1)} ${(186 - k * 34).toFixed(1)}) scale(${(0.6 + k * 0.8).toFixed(2)})`);
        z.style.opacity = (k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8).toFixed(2);
      }, ease.linear).then(() => z.remove());
    }
  }

  return {
    async enter() {
      idle = 0;
      dog.wake();
      dog.sleeping = false;
      dog.setEyes('open');
      parts.zzz.innerHTML = '';
      stop?.();
      stop = onFrame(tick);
      if (!this.played) {
        this.played = true;
        await intro(params.has('nointro'));
      } else {
        dog.lookAtPlayer();
        dog.happy(1);
      }
    },
    leave() {
      stop?.();
      stop = null;
    },
  };
})();

/* ==========================================================================
   PARTIE
   ========================================================================== */
const game = new Game(screens.game, cfg, {
  onWin: (s) => go('win', () => win.prepare(s)),
  onFail: (s) => go('fail', () => fail.prepare(s)),
});

/* ==========================================================================
   VICTOIRE
   ========================================================================== */
function rewardArt(item) {
  const pal = cfg.palette;
  if (item === 'brownie') return { vb: '-22 -22 44 44', svg: brownie() };
  if (item === 'scone') return { vb: '-22 -22 44 44', svg: scone(pal) };
  if (item === 'cappuccino') return { vb: '-40 -48 80 60', svg: cappuccino('heart', pal) };
  return { vb: '-20 -20 40 40', svg: cookie(15, pal) };
}
function stampSVG() {
  const id = 'st' + Math.floor(Math.random() * 1e6);
  const ring = `${cfg.brand.name.toUpperCase()} · DÉMO · ${cfg.brand.name.toUpperCase()} · DÉMO ·`;
  let specks = '';
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 27 + Math.random() * 18;
    specks += `<circle cx="${(Math.cos(a) * r).toFixed(1)}" cy="${(Math.sin(a) * r).toFixed(1)}" r="${(0.5 + Math.random() * 1.1).toFixed(2)}" fill="var(--cream)"/>`;
  }
  return `<svg viewBox="-50 -50 100 100"><defs><path id="${id}" d="M0 -35a35 35 0 1 1 -0.01 0"/></defs>
    <g style="color:var(--accent)">
      <circle r="45" fill="none" stroke="currentColor" stroke-width="3"/>
      <circle r="40.5" fill="none" stroke="currentColor" stroke-width="1"/>
      <circle r="24" fill="none" stroke="currentColor" stroke-width="1"/>
      <text style="font:700 8.6px var(--f-mono);letter-spacing:1.2px;fill:currentColor"><textPath href="#${id}">${esc(ring)}</textPath></text>
      <g transform="rotate(-8)"><rect x="-34" y="-9" width="68" height="18" rx="2" fill="var(--cream)" stroke="currentColor" stroke-width="2"/>
      <text y="5.2" text-anchor="middle" style="font:800 14px var(--f-title);letter-spacing:.5px;fill:currentColor">VALIDÉ</text></g>
      ${specks}
    </g></svg>`;
}

const win = (() => {
  const el = screens.win;
  const t = cfg.texts;
  const rw = cfg.reward;
  const art = rewardArt(rw.item);
  el.innerHTML = `
    <div class="end-head">
      <p class="kicker reveal">${esc(t.winKicker)}</p>
      <h2 class="reveal">${esc(t.winTitle)}</h2>
      <p class="lead reveal">${esc(t.winLine)}</p>
    </div>
    <div class="scene">
      <svg viewBox="-150 -128 300 140" aria-hidden="true">
        <path class="k" d="${hl(-148, 2, 148, 2, { ov: 0 })}"/>
        <g data-part="machine" transform="translate(4 0)">${espressoMachine()}</g>
        <g data-part="cupw"><g data-part="cup">${cappuccino(Math.random() < 0.2 ? 'dog' : 'rosetta', cfg.palette)}</g><g data-part="csteam" transform="translate(0 -40)">${steam(22)}</g></g>
        <svg class="wbag" x="-146" y="-80" width="62" height="80.6" viewBox="${BAG_VB}" overflow="visible">${playerBag(cfg.palette)}</svg>
        <svg class="wdog" x="78" y="-82" width="72" height="84" viewBox="${DOG_VB}" overflow="visible"></svg>
      </svg>
      <canvas class="wfx"></canvas>
    </div>
    <p class="score-line reveal"></p>
    <div class="ticket-wrap">
      <div class="ticket-clip"><div class="ticket" role="group" aria-label="Récompense de démonstration">
        <div class="main">
          <span class="oval">${esc(rw.kicker)}</span>
          <h4>${esc(rw.title)}</h4>
          <p class="txt">${esc(rw.text)}</p>
          ${rw.conditions?.length ? `<p class="cond">${rw.conditions.map(esc).join('<br>')}</p>` : ''}
          <div class="row"><span>${esc(cfg.brand.name)}</span><span>${esc(rw.code)}</span></div>
        </div>
        <div class="side"><svg viewBox="${art.vb}">${art.svg}</svg><small>Pour vous</small></div>
      </div></div>
      <div class="roll"></div>
      <div class="stamp">${stampSVG()}</div>
    </div>
    <p class="disclaimer">${esc(rw.disclaimer)}</p>
    <div class="end-actions pop"><button class="cta replay" type="button">${esc(t.replay)}</button><div class="end-links"><button class="ghost pdf-btn" type="button" aria-label="${esc(t.savePdfLong)}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3.2V12.6M6 8.8L10 12.8L14 8.8M4 15.8Q10 16.4 16 15.8"/></svg><span>${esc(t.savePdf)}</span></button><button class="ghost home-btn" type="button">${esc(t.home)}</button></div></div>`;
  const $ = (s) => el.querySelector(s);
  const dog = new Dog($('.wdog'), { id: 'wdog', manual: true });
  const fx = new Fx($('.wfx'), cfg.palette);
  const sc = $('.scene');
  const cv = $('.wfx');
  Object.assign(cv.style, { position: 'absolute', inset: '0', pointerEvents: 'none' });
  const bagSvg = $('.wbag');
  bagSvg.querySelector('[data-part="closed"]').style.display = '';
  bagSvg.querySelector('[data-part="fill"]').setAttribute('transform', 'translate(0 0)');
  const mach = $('[data-part="machine"]');
  const pour = mach.querySelector('[data-part="pour"]');
  const cupw = $('[data-part="cupw"]');
  const cup = $('[data-part="cup"]');
  const latte = cup.querySelector('.latte');
  const csteam = [...$('[data-part="csteam"]').querySelectorAll('path')];
  const clip = $('.ticket-clip');
  const roll = $('.roll');
  const stamp = $('.stamp');
  const wrap = $('.ticket-wrap');
  const actions = $('.end-actions');
  $('.replay').addEventListener('click', () => {
    audio.pop();
    go('game');
  });
  $('.home-btn').addEventListener('click', () => {
    audio.pop();
    go('home');
  });
  // Ticket en PDF : préparé dès que le ticket est tamponné, pour que le partage
  // (iPhone : « Enregistrer dans Fichiers ») parte directement du geste du joueur.
  const pdfBtn = $('.pdf-btn');
  const pdfLabel = pdfBtn.querySelector('span');
  let lastStats = null;
  let pdf = null;
  const makePDF = () => {
    const job = { ready: null };
    job.promise = ticketPDF({ cfg, art, stats: lastStats, date: new Date() }).then(
      (r) => (job.ready = r),
      (e) => {
        console.warn('Ticket PDF', e);
        return null;
      },
    );
    return job;
  };
  const pdfState = (txt, busy = false) => {
    pdfLabel.textContent = txt;
    pdfBtn.disabled = busy;
    pdfBtn.setAttribute('aria-busy', String(busy));
  };
  pdfBtn.addEventListener('click', async () => {
    audio.paper();
    pdf ??= makePDF();
    let file = pdf.ready;
    if (!file) {
      pdfState(t.savingPdf, true);
      file = await pdf.promise;
    }
    if (!file) {
      pdf = null;
      pdfState(t.savePdfError);
      setTimeout(() => pdfState(t.savePdf), 2600);
      return;
    }
    const res = await savePDF(file);
    if (res === 'cancelled') return pdfState(t.savePdf);
    pdfState(t.savedPdf);
    setTimeout(() => pdfState(t.savePdf), 2400);
  });
  let stop = null;
  let seq = null;
  let steamOn = false;
  // Gestion de la vapeur de la tasse
  function steamTick(T) {
    if (!steamOn || reduced.matches) return;
    csteam.forEach((p, i) => {
      if (!p.dataset.len) p.dataset.len = localStroke(p);
      const len = +p.dataset.len;
      const seg = len * 0.5;
      const ph = ((T * 0.45 + i * 0.33) % 1 + 1) % 1;
      p.style.strokeDasharray = `${seg.toFixed(1)} ${(len + seg).toFixed(1)}`;
      p.style.strokeDashoffset = (seg - (len + seg) * ph).toFixed(1);
      p.style.opacity = Math.sin(ph * Math.PI).toFixed(2);
    });
  }
  const cupPos = (x, y, s) => cupw.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${s.toFixed(3)})`);
  // la tasse se pose sous le groupe gauche (x = 4 - 24 = -20 ; égouttoir en y = -4)
  const CUP = { x: -20, y: -4, s: 0.5 };
  return {
    prepare(stats) {
      lastStats = stats;
      pdf = null;
      pdfState(t.savePdf);
      const secs = stats.time.toFixed(1).replace('.', ',');
      $('.score-line').innerHTML = `<b>${stats.score}</b> grains récoltés en <b>${secs} s</b>`;
      el.querySelectorAll('.reveal').forEach((r) => r.classList.remove('in'));
      actions.classList.remove('in');
      clip.style.clipPath = 'inset(0 0 100% 0)';
      stamp.style.opacity = 0;
      roll.style.display = 'none';
      $('.disclaimer').style.opacity = 0;
      cupPos(-160, CUP.y, CUP.s);
      cupw.style.opacity = 0;
      latte.style.opacity = 0;
      pour.setAttribute('opacity', 0);
      mach.style.opacity = 1;
      csteam.forEach((p) => (p.style.opacity = 0));
      steamOn = false;
    },
    async enter() {
      const r = sc.getBoundingClientRect();
      fx.resize(r.width, r.height, Math.min(2, devicePixelRatio || 1));
      fx.clear();
      stop?.();
      stop = onFrame((dt, T) => {
        dog.update(dt);
        fx.update(dt);
        fx.draw();
        steamTick(T);
      });
      seq = new Seq();
      const skip = () => seq.skip();
      el.addEventListener('pointerdown', skip);
      dog.celebrate();
      dog.lookAtPlayer();
      const toFx = (sx, sy) => {
        // coordonnées de la scène SVG → canvas
        const k = Math.min(r.width / 300, r.height / 140);
        const ox = (r.width - 300 * k) / 2;
        const oy = (r.height - 140 * k) / 2;
        return [ox + (sx + 150) * k, oy + (sy + 128) * k];
      };
      el.querySelectorAll('.end-head .reveal').forEach((x, i) => setTimeout(() => x.classList.add('in'), seq.done ? 0 : 80 + i * 110));
      audio.victory();
      await seq.wait(0.5);
      // 5–6. la machine prépare un café, une jolie tasse apparaît
      cupw.style.opacity = 1;
      await seq.tween(0.55, (k) => cupPos(-160 + (CUP.x + 160) * k, CUP.y, CUP.s), ease.settle);
      audio.cup();
      pour.setAttribute('opacity', 1);
      audio.pour();
      await seq.tween(0.9, (k) => {
        pour.querySelectorAll('path').forEach((p) => p.setAttribute('stroke-dasharray', `${(24 * Math.min(1, k * 3)).toFixed(1)} 40`));
      }, ease.linear);
      pour.setAttribute('opacity', 0);
      await seq.tween(0.45, (k) => {
        latte.style.opacity = k;
        latte.setAttribute('transform', `translate(0 -32.8) scale(${(0.4 + 0.6 * k).toFixed(3)} ${(0.4 * (0.4 + 0.6 * k)).toFixed(3)})`);
      }, ease.outBack);
      audio.special(6);
      steamOn = true;
      // la tasse passe au premier plan
      await seq.tween(0.65, (k) => {
        cupPos(CUP.x + (4 - CUP.x) * k, CUP.y + 8 * k, CUP.s + (1.12 - CUP.s) * k);
        mach.style.opacity = (1 - 0.72 * k).toFixed(2);
      }, ease.settle);
      const [fxX, fxY] = toFx(4, -36);
      fx.celebrate(fxX, fxY, 0.7, 16);
      el.querySelector('.score-line').classList.add('in');
      // 7. le ticket se déroule
      await seq.wait(0.15);
      const full = clip.offsetHeight;
      roll.style.display = reduced.matches ? 'none' : '';
      audio.unroll();
      await seq.tween(0.75, (k) => {
        clip.style.clipPath = `inset(0 0 ${((1 - k) * 100).toFixed(2)}% 0)`;
        roll.style.top = (full * k - 6).toFixed(1) + 'px';
        roll.style.transform = `scaleY(${(1 - k * 0.4).toFixed(2)})`;
      }, ease.outCubic);
      roll.style.display = 'none';
      clip.style.clipPath = '';
      // 8. le tampon valide la récompense
      await seq.tween(0.2, (k) => {
        stamp.style.opacity = (0.92 * Math.min(1, k * 2)).toFixed(2);
        stamp.style.transform = `scale(${(2.3 - 1.3 * k).toFixed(3)}) rotate(${(-22 + 12 * k).toFixed(1)}deg)`;
      }, ease.inCubic);
      audio.stamp();
      buzz([30, 30, 15]);
      const wr = wrap.getBoundingClientRect();
      const sr = stamp.getBoundingClientRect();
      const ox = sr.left - r.left + sr.width / 2;
      const oy = sr.top - r.top + sr.height / 2;
      for (let i = 0; i < 9; i++) fx.add({ type: 'dot', x: ox + rand(-40, 40), y: oy + rand(-40, 40), size: rand(0.8, 2), fill: 'accent', life: 0.9, vx: rand(-40, 40), vy: rand(-40, 40), drag: 6 });
      await seq.tween(0.32, (k) => (wrap.style.transform = `translate(${(Math.sin(k * 40) * 3 * (1 - k)).toFixed(2)}px, ${(Math.cos(k * 33) * 2 * (1 - k)).toFixed(2)}px)`), ease.linear);
      wrap.style.transform = '';
      $('.disclaimer').style.transition = 'opacity .5s';
      $('.disclaimer').style.opacity = 1;
      actions.classList.add('in');
      pdf ??= makePDF();
      el.removeEventListener('pointerdown', skip);
      // état final garanti
      el.querySelectorAll('.reveal').forEach((x) => x.classList.add('in'));
      stamp.style.opacity = 0.92;
      stamp.style.transform = 'rotate(-10deg)';
      clip.style.clipPath = '';
      cupw.style.opacity = 1;
      latte.style.opacity = 1;
      latte.setAttribute('transform', 'translate(0 -32.8) scale(1 .4)');
      cupPos(4, CUP.y + 8, 1.12);
      mach.style.opacity = 0.28;
      steamOn = true;
    },
    leave() {
      stop?.();
      stop = null;
      seq?.skip();
    },
  };
})();

/* ==========================================================================
   ÉCHEC (bienveillant)
   ========================================================================== */
const fail = (() => {
  const el = screens.fail;
  const t = cfg.texts;
  el.innerHTML = `
    <div class="end-head">
      <p class="kicker reveal"></p>
      <h2 class="reveal">${esc(t.failTitle)}</h2>
      <p class="lead reveal"></p>
    </div>
    <div class="scene">
      <svg viewBox="-130 -118 260 126" aria-hidden="true">
        <path class="k" d="${hl(-128, 2, 128, 2, { ov: 0 })}"/>
        <svg class="fbag" x="-96" y="-84" width="66" height="85.8" viewBox="${BAG_VB}" overflow="visible">${playerBag(cfg.palette)}</svg>
        <g data-part="spill" transform="translate(-28 0)"></g>
        <svg class="fdog" x="0" y="-110" width="96" height="112" viewBox="${DOG_VB}" overflow="visible"></svg>
      </svg>
    </div>
    <div class="end-actions pop"><button class="cta replay" type="button">${esc(t.replay)}</button><button class="ghost home-btn" type="button">${esc(t.home)}</button></div>
    <p class="end-foot">${esc(t.prototype)}</p>`;
  const $ = (s) => el.querySelector(s);
  const dog = new Dog($('.fdog'), { id: 'fdog', manual: true });
  const bagSvg = $('.fbag');
  const fillG = bagSvg.querySelector('[data-part="fill"]');
  // un grain posé en équilibre sur la truffe de Noisette
  const face = $('.fdog [data-part="face"]');
  const nb = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  nb.innerHTML = `<g data-part="nbean">${bean(5)}</g>`;
  face.appendChild(nb);
  const nbean = nb.firstElementChild;
  const eyes = [...$('.fdog .eo').querySelectorAll('path')];
  // quelques grains tombés à côté du sachet
  let spill = '';
  [[0, -3, 30], [8, -2.6, -50], [15, -3, 80]].forEach(([x, y, a], i) => (spill += `<g transform="translate(${x} ${y}) rotate(${a}) scale(.3)">${bean(20 + i)}</g>`));
  $('[data-part="spill"]').innerHTML = spill;
  const actions = $('.end-actions');
  $('.replay').addEventListener('click', () => {
    audio.pop();
    go('game');
  });
  $('.home-btn').addEventListener('click', () => {
    audio.pop();
    go('home');
  });
  let stop = null;
  let stats = null;
  let beanY = -60;
  let beanV = 0;
  let landed = false;
  return {
    prepare(s) {
      stats = s;
      const n = Math.max(1, s.target - s.score);
      $('.kicker').textContent = `${s.score} / ${s.target} grains`;
      $('.lead').textContent = fill(t.failLine, cfg, { n }).replace(/ 1 grains/, ' 1 grain');
      el.querySelectorAll('.reveal').forEach((r) => r.classList.remove('in'));
      actions.classList.remove('in');
      fillG.setAttribute('transform', `translate(0 ${(34 * (1 - s.fill)).toFixed(1)})`);
      beanY = -70;
      beanV = 0;
      landed = false;
      nbean.style.opacity = 0;
      eyes.forEach((p) => p.removeAttribute('transform'));
    },
    async enter() {
      const seq = new Seq();
      stop?.();
      dog.setEyes('open');
      dog.look(-0.7, 0.5);
      dog.tilt(99, 14);
      let T = 0;
      stop = onFrame((dt) => {
        T += dt;
        dog.update(dt);
        // le grain tombe, rebondit sur la truffe, puis tient en équilibre
        if (!landed) {
          beanV += 600 * dt;
          beanY += beanV * dt;
          if (beanY >= 0) {
            beanY = 0;
            if (beanV > 60) {
              beanV *= -0.35;
              audio.tick(true);
              dog.surprise(0.6);
            } else {
              landed = true;
              beanV = 0;
              // regard qui louche vers le grain
              eyes[0]?.setAttribute('transform', 'translate(1.1 1)');
              eyes[1]?.setAttribute('transform', 'translate(-1.1 1)');
              dog.look(0, 0.6);
            }
          }
        }
        const wob = landed && !reduced.matches ? Math.sin(T * 3.1) * 9 : 0;
        nbean.setAttribute('transform', `translate(60 ${(45.8 + beanY).toFixed(2)}) rotate(${(90 + wob).toFixed(2)}) scale(.42)`);
      });
      el.querySelectorAll('.reveal').forEach((x, i) => setTimeout(() => x.classList.add('in'), 60 + i * 110));
      audio.soft();
      await seq.wait(0.7);
      nbean.style.opacity = 1;
      if (reduced.matches) {
        beanY = 0;
        landed = true;
      }
      await seq.wait(0.5);
      actions.classList.add('in');
    },
    leave() {
      stop?.();
      stop = null;
      dog.tiltT = 0;
      dog.headRot.target = 0;
    },
  };
})();

if (params.has('debug')) window.__57 = { game, home, win, fail, go, audio };

/* ==========================================================================
   DÉMARRAGE
   ========================================================================== */
const start = params.get('screen');
if (start === 'win' || start === 'fail') {
  const demo = { won: start === 'win', score: start === 'win' ? cfg.game.target : Math.round(cfg.game.target * 0.74), target: cfg.game.target, time: 24.6, caught: 50, missed: 9, bestStreak: 14, fill: start === 'win' ? 1 : 0.74 };
  (start === 'win' ? win : fail).prepare(demo);
  go(start);
} else if (start === 'game') {
  go('game');
} else {
  go('home');
}
