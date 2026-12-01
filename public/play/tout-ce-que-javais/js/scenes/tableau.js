// TOUT CE QUE J'AVAIS — le moteur des « tableaux » : une scène écrite comme un petit scénario.
//
// Chaque tableau montre une illustration du catalogue (ou plusieurs calques), en pleine page si elle est
// au format paysage, sinon posée sur la page comme une case de roman graphique. Si l'illustration finale
// manque, son image provisoire (art/provisoires.json) prend la place — jamais de vide.
// Le scénario est une fonction async qui enchaîne : images, paroles, gestes, musique, ambiance.
import { W, H, U, clamp, glow, Snow } from '../game.js';
import { blurred, lightMap, sepia } from '../assets.js';
import { Viewfinder, polaroid } from './camera.js';

const ease = (t) => t * t * (3 - 2 * t);
// mode test (?auto) : les gestes s'accomplissent seuls
const AUTO = /[?&]auto/.test(location.search);

// où poser une image : pleine page (paysage) ou case sur la page
export function panelRect(img, side = 'center', scale = 1, v = { x0: 0, y0: 0, x1: W, y1: H }) {
  const a = img.aspect || img.w / img.h;
  const vw = v.x1 - v.x0, vh = v.y1 - v.y0, cxv = (v.x0 + v.x1) / 2, cyv = (v.y0 + v.y1) / 2;
  const petite = img.small || (img.provisoire && img.w < 700);
  if (a >= 1.35 && !petite) {
    // pleine page : un calque du jeu garde sa place ; une image provisoire recouvre la page
    if (!img.provisoire) return { x: img.x, y: img.y, w: img.w, h: img.h, full: true };
    const k = Math.max(W / img.w, H / img.h) * scale;
    return { x: (W - img.w * k) / 2, y: (H - img.h * k) / 2, w: img.w * k, h: img.h * k, full: true };
  }
  // une case sur la page, toujours entière dans la partie visible de l'écran
  const small = img.w < 500 && a < 1.35;
  let h = vh * (small ? 0.62 : 0.86) * scale, w = h * a;
  const maxw = side === 'center' ? 0.62 : 0.5;
  if (w > vw * maxw) { w = vw * maxw; h = w / a; }
  if (h > vh * 0.9) { h = vh * 0.9; w = h * a; }
  const cx = side === 'left' ? v.x0 + vw * 0.33 : side === 'right' ? v.x0 + vw * 0.67 : cxv;
  return { x: cx - w / 2, y: cyv - h / 2, w, h, full: false };
}

export class Tableau {
  constructor(script, { ids = [], weather = null } = {}) { this.script = script; this.ids = ids; this.weatherKind = weather; }

  async load() {
    // pré-chargement : tout ce que le scénario affichera
    for (const id of this.ids) await this.img(id);
  }
  async img(id) { return id ? this.game.assets.get(id, { placeholder: false }) : null; }

  enter() {
    const g = this.game;
    this.dead = false; this.t = 0;
    this.layers = []; this.prev = null; this.mix = 1; this.fadeDur = 1.5;
    this.cam = { z: 1, x: W / 2, y: H / 2 }; this.kb = null;
    this.insetImg = null; this.insetA = 0; this.insetSide = 'right';
    this.ghosts = []; this.dimmed = []; this.lightA = 0.18; this.flicker = 0;
    this.gesture = null; this.ink = null; this.fog = null; this.vf = null; this.wrap = null; this.blur = 0; this.extra = null; this.flicker = 0;
    this.holdK = 0; this.holdAt = null; this.nudge = 0; this.sparks = [];
    this.weather = this.weatherKind ? new Snow(this.weatherKind === 'rain' ? 240 : 160, { rain: this.weatherKind === 'rain' }) : null;
    this.weatherA = this.weather ? 1 : 0;
    g.focusX = W / 2; g.focusY = H / 2;
    Promise.resolve().then(() => this.script(this, g)).then(() => { if (!this.dead) this.done && this.done(); }).catch((e) => { if (e !== 'stop') console.error(e); });
  }
  exit() { this.dead = true; this.dom && this.dom.remove(); this.hintEl && this.hintEl.remove(); }
  live() { if (this.dead) throw 'stop'; }

  // ---------- images ----------
  async show(ids, { fade = 1.5, side = 'center', kb = null, scale = 1, tilt = null, cover = false } = {}) {
    this.live();
    if (!Array.isArray(ids)) ids = [ids];
    const imgs = (await Promise.all(ids.map((id) => this.img(id)))).filter(Boolean);
    // une image provisoire est complète : on n'empile rien dessus
    const first = imgs[0];
    const layers = first && first.provisoire ? [first] : imgs.filter((x) => !x.provisoire);
    this.prev = { layers: this.layers, rect: this.rect, tilt: this.tilt, cam: { ...this.cam } };
    this.layers = layers; this.side = side;
    this.layout = first ? { first, side, scale, cover } : null;
    this.relayout();
    this.tilt = tilt ?? (this.rect && !this.rect.full ? (Math.random() - 0.5) * 0.02 : 0);
    this.mix = 0; this.fadeDur = fade;
    this.cam = { z: 1, x: W / 2, y: H / 2 }; this.kb = kb ? { ...kb, t: 0 } : null;
    await this.wait(fade * 0.9);
  }
  vis() { return this.game.visibleWorld(); }
  // recalcule la place de l'image (au changement d'orientation, de taille d'écran)
  relayout() {
    const L = this.layout; if (!L) { this.rect = null; return; }
    const a = L.first.aspect || L.first.w / L.first.h;
    if (L.cover) { const k = Math.max(W / a, H); this.rect = { x: (W - k * a) / 2, y: (H - k) / 2, w: k * a, h: k, full: true }; }
    else this.rect = panelRect(L.first, L.side, L.scale, this.vis());
  }
  // un point de l'image courante (coordonnées relatives 0..1) dans le monde
  rel(rx, ry) { const r = this.rect || { x: 0, y: 0, w: W, h: H }; return [r.x + rx * r.w, r.y + ry * r.h]; }
  // gros plan progressif (plan « Ken Burns »)
  zoom(z, rx = 0.5, ry = 0.5, dur = 6) { const [x, y] = this.rel(rx, ry); this.kb = { from: { ...this.cam }, to: { z, x, y }, dur, t: 0 }; }
  async inset(id, { side = 'right' } = {}) { this.insetImg = id ? await this.img(id) : null; this.insetSide = side; this.insetA = 0; }
  ghost(id, a = 0.6) { return this.img(id).then((im) => { if (im) this.ghosts.push({ im, a: 0, target: a }); }); }
  dim(rx, ry, r) { this.dimmed.push({ rx, ry, r, a: 0 }); }

  // ---------- temps, paroles, musique ----------
  wait(s) { return new Promise((res, rej) => setTimeout(() => (this.dead ? rej('stop') : res()), s * 1000)); }
  say(text, { at = 'bottom', who = 'note', dur = 3.2, wait = true } = {}) {
    this.live();
    const r = this.rect || { x: 0, y: 0, w: W, h: H, full: true };
    const v = this.vis(), vw = v.x1 - v.x0, vh = v.y1 - v.y0;
    // la marge réellement visible de chaque côté de la case
    const mL = r.full ? vw * 0.4 : Math.max(0, r.x - v.x0), mR = r.full ? vw * 0.4 : Math.max(0, v.x1 - (r.x + r.w));
    let x = (v.x0 + v.x1) / 2, y = v.y0 + vh * 0.9, maxw = vw * 0.8;
    const insetHere = (side) => this.insetImg && this.insetSide === side;
    if (Array.isArray(at)) [x, y] = this.rel(at[0], at[1]);
    else if (at === 'top') y = v.y0 + vh * 0.09;
    else if (at === 'center') y = v.y0 + vh * 0.5;
    else if (at === 'left') { x = r.full ? v.x0 + vw * 0.22 : v.x0 + mL / 2; maxw = r.full ? vw * 0.36 : mL * 0.88; y = v.y0 + vh * (insetHere('left') ? 0.26 : 0.5); }
    else if (at === 'right') { x = r.full ? v.x1 - vw * 0.22 : v.x1 - mR / 2; maxw = r.full ? vw * 0.36 : mR * 0.88; y = v.y0 + vh * (insetHere('right') ? 0.26 : 0.5); }
    // marge trop étroite (écran étroit) : la phrase passe en bas, sur toute la largeur
    if ((at === 'left' || at === 'right') && maxw < vw * 0.14) { x = (v.x0 + v.x1) / 2; y = v.y0 + vh * 0.9; maxw = vw * 0.8; }
    const onImage = r.full || (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h);
    const color = onImage ? (who === 'note' ? 'narr' : who) : who === 'note' ? 'note' : who + ' ink';
    const p = this.game.say(text, { x, y, who: color, dur, maxw });
    return wait ? p : Promise.resolve();
  }
  music(state, { set = null, flag = null, fade = 3 } = {}) {
    const m = this.game.music;
    if (set) m.set(set);
    if (flag) m.flag(flag);
    if (state && m.state !== state) { m.flags = flag ? { [flag]: true } : {}; m.goTo(state, { at: 'bar', fade }); }
  }
  amb(mix, distance = 0) { this.game.sfx.ambience(Object.assign({ hush: 1 }, mix)); this.game.sfx.setDistance(distance, 2); }
  grade(target, dur = 2) {
    const g = this.game.grade, from = { ...g }, t0 = this.game.time;
    const step = () => { if (this.dead) return; const k = ease(clamp((this.game.time - t0) / dur)); for (const key of Object.keys(target)) g[key] = from[key] + (target[key] - (from[key] || 0)) * k; if (k < 1) requestAnimationFrame(step); };
    step();
  }

  // ---------- gestes ----------
  hint(kind, x, y, label = '') {
    this.hintEl && this.hintEl.remove();
    const h = this.game.hint(kind, x, y);
    if (label) { const l = h.el.querySelector('.mot-geste'); if (l) l.textContent = label; }
    this.hintEl = h.el; return h;
  }
  // réussite d'un geste : une éclosion de lumière, une note du thème, une vibration
  reussite(x, y, big = 1) {
    const g = this.game;
    g.bloom(x, y, big); g.haptic(18);
    const notes = [67, 70, 74, 75, 79];
    g.music.cue('note', { midi: notes[(this.nReussites = (this.nReussites || 0) + 1) % notes.length] + 12, vel: 0.24, dur: 3 });
  }
  tap({ at = null, hint = true, r = 0.18, label = 'toucher' } = {}) {
    this.live(); this.autoplay();
    const [x, y] = at ? this.rel(at[0], at[1]) : [W / 2, H * 0.7];
    const h = hint ? this.hint('tap', x, y, label) : null;
    return new Promise((res) => (this.gesture = { kind: 'tap', x, y, r: at ? r * W : 1e9, done: () => { h && h.remove(); this.reussite(x, y, 0.6); res(); } }));
  }
  hold({ at = null, dur = 3, onP = null, decay = 0.6, hint = true, label = 'maintenir' } = {}) {
    this.live(); this.autoplay();
    const [x, y] = at ? this.rel(at[0], at[1]) : [W / 2, H * 0.62];
    const h = hint ? this.hint('hold', x, y, label) : null;
    return new Promise((res) => (this.gesture = { kind: 'hold', p: 0, dur, onP, decay, tx: x, ty: y, beat: 0, done: () => { h && h.remove(); this.reussite(this.game.touchAt ? this.game.touchAt[0] : x, this.game.touchAt ? this.game.touchAt[1] : y, 1.2); res(); } }));
  }
  drag({ dir = 'right', dist = 0.35, at = null, onP = null, hint = true, label = 'glisser' } = {}) {
    this.live(); this.autoplay();
    const [x, y] = at ? this.rel(at[0], at[1]) : [W / 2, H * 0.6];
    const h = hint ? this.hint('drag-' + (dir === 'left' ? 'left' : 'right'), x, y, label) : null;
    if (h && (dir === 'down' || dir === 'up')) h.el.style.transform = `rotate(${dir === 'down' ? 90 : -90}deg)`;
    return new Promise((res) => (this.gesture = { kind: 'drag', dir, p: 0, dist: dist * W, onP, done: () => { h && h.remove(); this.nudge = 0; const t = this.game.touchAt || [x, y]; this.reussite(t[0], t[1], 0.9); res(); } }));
  }
  // dessiner : « ink » (crayon), « color » (aquarelle), « fog » (essuyer la buée)
  dessiner({ mode = 'ink', need = 1.2, onStroke = null, hint = true, label = null } = {}) {
    this.live(); this.autoplay();
    if (!this.ink) { this.ink = document.createElement('canvas'); this.ink.width = W / 2; this.ink.height = H / 2; }
    if (mode === 'fog') {
      this.fog = document.createElement('canvas'); this.fog.width = W / 4; this.fog.height = H / 4;
      const f = this.fog.getContext('2d'); f.fillStyle = 'rgba(236,232,236,0.86)'; f.fillRect(0, 0, this.fog.width, this.fog.height);
      for (let i = 0; i < 400; i++) { f.fillStyle = `rgba(255,255,255,${Math.random() * 0.3})`; f.beginPath(); f.arc(Math.random() * W / 4, Math.random() * H / 4, Math.random() * 3, 0, 6.3); f.fill(); }
    }
    const h = hint ? this.hint('drag', W / 2, H / 2) : null;
    if (h) { const l = h.el.querySelector('.mot-geste'); if (l) l.textContent = label || (mode === 'fog' ? 'essuyer la buée du doigt' : 'dessiner du doigt'); }
    return new Promise((res) => (this.gesture = { kind: 'draw', mode, len: 0, need: need * W, onStroke, last: null, done: () => { h && h.remove(); this.reussite(W / 2, H / 2, 1.4); res(); } }));
  }
  // viseur : cadrer un point de l'image (relatif), maintenir pour la mise au point, relâcher pour déclencher
  async photo({ at = [0.5, 0.4], zoom = 1.45, tag = 'photo', caption = '' } = {}) {
    this.live(); this.autoplay();
    const g = this.game;
    const [tx, ty] = this.rel(at[0], at[1]);
    const vf = (this.vf = new Viewfinder(g, { zoom, aim: [W / 2 + (tx - W / 2) * 0.4, H / 2 + (ty - H / 2) * 0.4], bounds: [W * 0.2, H * 0.2, W * 0.8, H * 0.8] }));
    vf.enter();
    vf.magnet = () => ({ x: tx, y: ty, k: 0.5, hold: 1.6 });
    const h = this.hint('hold', W / 2, H * 0.68, 'maintenir : mise au point · relâcher : photo');
    await new Promise((res) => (this.gesture = { kind: 'photo', tx, ty, done: res }));
    h.remove();
    g.sfx.shutter(); g.haptic(22);
    this.captureNext = true;
    await this.wait(1.1);
    vf.exit();
    await polaroid(g, this.photoCanvas, caption);
    g.addPhoto(this.photoCanvas, tag);
    await this.wait(0.8);
    this.vf = null;
  }
  // éléments en papier posés sur la page (carnet, choix, cartes, album) — en HTML pour la netteté du texte
  page(html, cls = '') {
    this.dom && this.dom.remove();
    const d = document.createElement('div'); d.className = 'feuille ' + cls; d.innerHTML = html;
    document.getElementById('ui').appendChild(d); this.dom = d;
    requestAnimationFrame(() => d.classList.add('on'));
    return d;
  }
  async closePage() { if (!this.dom) return; this.dom.classList.remove('on'); const d = this.dom; this.dom = null; await this.wait(0.7); d.remove(); }
  choose(options, { title = '' } = {}) {
    this.live(); this.autoplay();
    const d = this.page(`${title ? `<p class="titre">${title}</p>` : ''}<ul>${options.map((o, i) => `<li data-i="${i}">${o}</li>`).join('')}</ul>`, 'liste');
    return new Promise((res) => d.querySelectorAll('li').forEach((li) => (li.onclick = () => { this.game.sfx.pencil(0.05); this.game.haptic(8); li.classList.add('pris'); setTimeout(() => res(+li.dataset.i), 700); })));
  }
  // écrire dans le carnet : on glisse le doigt sur la page, les mots apparaissent sous lui
  ecrire(lines, { gauche = '', label = 'glisser le doigt sur la page pour écrire' } = {}) {
    this.live(); this.autoplay();
    const g = this.game;
    const d = this.page(`<div class="pages"><div class="p g">${gauche}</div><div class="p d ecriture">${lines.map((l) => `<p class="ligne">${[...l].map((c) => `<span>${c}</span>`).join('')}</p>`).join('')}</div></div><p class="consigne">${label}</p>`, 'carnet');
    const spans = [...d.querySelectorAll('.ecriture span')];
    let n = 0, last = null, acc = 0;
    const page = d.querySelector('.pages');
    return new Promise((res) => {
      const move = (e) => {
        if (last === null) return;
        acc += Math.hypot(e.clientX - last[0], e.clientY - last[1]); last = [e.clientX, e.clientY];
        while (acc > 9 && n < spans.length) { acc -= 9; spans[n++].classList.add('vu'); if (n % 3 === 0) g.sfx.pencil(0.035); if (n % 6 === 0) g.haptic(3); }
        if (n >= spans.length) { page.onpointermove = null; last = null; d.querySelector('.consigne').classList.add('fini'); g.bloom(W * 0.66, H * 0.45, 1.2); g.haptic(18); g.music.cue('note', { midi: 79, vel: 0.24 }); setTimeout(async () => { await this.closePage(); res(); }, 2200); }
      };
      page.onpointerdown = (e) => { last = [e.clientX, e.clientY]; page.setPointerCapture(e.pointerId); };
      page.onpointermove = move;
      page.onpointerup = () => (last = null);
      if (/[?&]auto/.test(location.search)) setTimeout(() => { spans.forEach((x) => x.classList.add('vu')); n = spans.length; move({ clientX: 0, clientY: 0 }); last = [0, 0]; move({ clientX: 1, clientY: 0 }); }, 1500);
    });
  }

  // un carnet : des doubles pages qu'on tourne en glissant ; maintenir le doigt sur une page « réveille » son souvenir
  carnet(spreads, { onWarm = null, fin = 'Fermer le carnet' } = {}) {
    this.live(); this.autoplay();
    const d = this.page(`<div class="pages"></div><div class="nav"><button class="prec" aria-label="page précédente">‹</button><p class="consigne">glisser pour tourner les pages · maintenir le doigt sur un souvenir pour le revivre</p><button class="suiv" aria-label="page suivante">›</button></div><button class="suite">${fin}</button>`, 'carnet');
    const box = d.querySelector('.pages');
    let i = 0;
    const turn = (dir) => { const n = clamp(i + dir, 0, spreads.length - 1); if (n === i) return; i = n; this.game.sfx.paper(0.08, 0.3); this.game.haptic(5); box.classList.remove('tourne'); void box.offsetWidth; box.classList.add('tourne'); render(); };
    d.querySelector('.prec').onclick = () => turn(-1);
    d.querySelector('.suiv').onclick = () => turn(1);
    const render = () => {
      const s = spreads[i];
      box.innerHTML = `<div class="p g">${s[0] || ''}</div><div class="p d">${s[1] || ''}</div><div class="num">${i + 1} / ${spreads.length}</div>`;
      d.querySelector('.prec').disabled = i === 0; d.querySelector('.suiv').disabled = i === spreads.length - 1;
      d.querySelector('.suite').classList.toggle('visible', i === spreads.length - 1);
      box.querySelectorAll('.p').forEach((p) => {
        p.onpointerdown = () => { if (!p.textContent.trim()) return; p.classList.add('chaud'); this.game.haptic(10); onWarm && onWarm(i); };
        p.onpointerup = p.onpointerleave = () => p.classList.remove('chaud');
      });
    };
    let x0 = null;
    box.onpointerdown = (e) => (x0 = e.clientX);
    box.onpointerup = (e) => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) < 30) return; turn(dx < 0 ? 1 : -1); };
    render();
    return new Promise((res) => (d.querySelector('.suite').onclick = async () => { this.hintEl && this.hintEl.remove(); await this.closePage(); res(); }));
  }
  // l'album : des photos instantanées ; en toucher une fait revenir un écho du souvenir
  album(photos) {
    this.live(); this.autoplay();
    const d = this.page(`<div class="photos">${photos.map((p, i) => `<figure data-i="${i}" style="--r:${((i * 37) % 9) - 4}deg"><img src="${p.src}" alt=""><figcaption>${p.cap}</figcaption></figure>`).join('')}</div><button class="suite">Refermer l’album</button>`, 'album');
    d.querySelectorAll('figure').forEach((f) => (f.onclick = () => { d.querySelectorAll('figure').forEach((x) => x.classList.remove('vu')); f.classList.add('vu'); this.game.music.cue('echo', { love: true }); this.game.sfx.paper(0.05, 0.2); this.game.haptic(6); }));
    return new Promise((res) => (d.querySelector('.suite').onclick = async () => { await this.closePage(); res(); }));
  }
  // des cartes qu'on écarte une à une (l'agenda)
  cartes(items, { need = 3, title = '' } = {}) {
    this.live(); this.autoplay();
    const d = this.page(`${title ? `<p class="titre">${title}</p>` : ''}<div class="jours">${items.map((c, i) => `<div class="carte" data-i="${i}">${c}</div>`).join('')}</div>`, 'agenda');
    let n = 0;
    return new Promise((res) => d.querySelectorAll('.carte').forEach((c) => {
      let x0 = null;
      const go = () => { if (c.classList.contains('partie')) return; c.classList.add('partie'); n++; this.game.sfx.paper(0.06, 0.2); this.game.haptic(6); this.onCarte && this.onCarte(n); if (n >= need) setTimeout(res, 900); };
      c.onpointerdown = (e) => (x0 = e.clientX); c.onpointerup = (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 25) go(); x0 = null; }; c.onclick = go;
    }));
  }

  autoplay() {
    if (!AUTO) return;
    setTimeout(() => {
      const G = this.gesture;
      if (G && G.kind !== 'photo') { this.gesture = null; G.done(); }
      if (G && G.kind === 'photo') { this.captureNext = true; setTimeout(() => { this.gesture = null; G.done(); }, 100); }
      const d = this.dom;
      if (d) { const el = d.querySelector('li, .carte:not(.partie), figure') ; if (d.classList.contains('agenda')) d.querySelectorAll('.carte').forEach((c) => c.click()); else if (el && d.classList.contains('liste')) el.click(); const b = d.querySelector('.suite'); if (b) setTimeout(() => b.click(), 400); }
    }, 1500);
  }

  onDown(x, y) {
    const G = this.gesture; if (!G) return;
    if (G.kind === 'tap' && Math.hypot(x - G.x, y - G.y) < G.r) { this.gesture = null; this.game.haptic(6); G.done(); }
    if (G.kind === 'draw') G.last = [x, y];
  }
  onMove(x, y, dx, dy) {
    const G = this.gesture; if (!G) return;
    if (G.kind === 'drag') {
      const d = G.dir === 'right' ? dx : G.dir === 'left' ? -dx : G.dir === 'up' ? -dy : dy;
      const before = G.p;
      G.p = clamp(G.p + d / G.dist); G.onP && G.onP(G.p);
      this.nudge = G.p * 50 * U * (G.dir === 'left' || G.dir === 'up' ? -1 : 1); this.nudgeDir = G.dir;
      if (Math.floor(G.p * 6) > Math.floor(before * 6)) { this.game.sfx.paper(0.025, 0.06); this.game.haptic(4); }
      if (G.p >= 1) { this.gesture = null; G.done(); }
    }
    if (G.kind === 'draw' && G.last) {
      const [lx, ly] = G.last; G.last = [x, y];
      const seg = Math.hypot(x - lx, y - ly); G.len += seg;
      const c = (G.mode === 'fog' ? this.fog : this.ink).getContext('2d');
      const k = G.mode === 'fog' ? 0.25 : 0.5;
      c.lineCap = 'round'; c.lineJoin = 'round';
      if (G.mode === 'fog') { c.globalCompositeOperation = 'destination-out'; c.strokeStyle = 'rgba(0,0,0,0.9)'; c.lineWidth = 60 * k * U; }
      else if (G.mode === 'color') { const pal = ['#c98aa0', '#8fa6c9', '#e0b06b', '#9db48f', '#b08ac9', '#d98f73']; c.globalCompositeOperation = 'multiply'; c.strokeStyle = pal[Math.floor(this.t * 0.7) % pal.length] + '55'; c.lineWidth = (26 + Math.random() * 14) * k * U; }
      else { c.globalCompositeOperation = 'source-over'; c.strokeStyle = 'rgba(70,52,66,0.85)'; c.lineWidth = (2.2 + Math.random()) * k * U; }
      c.beginPath(); c.moveTo(lx * k, ly * k); c.lineTo(x * k, y * k); c.stroke();
      if (Math.random() < 0.3) this.game.sfx.pencil(0.02);
      G.onStroke && G.onStroke(clamp(G.len / G.need));
      if (G.len >= G.need) { this.gesture = null; G.done(); }
    }
    if (G.kind === 'photo' && this.vf) this.vf.drag(dx, dy, 0.7);
  }
  onUp() {
    const G = this.gesture; if (!G) return;
    if (G.kind === 'draw') G.last = null;
    if (G.kind === 'photo' && this.vf && this.vf.ready) { this.gesture = null; G.done(); }
  }

  update(dt) {
    const g = this.game;
    this.t += dt;
    if (this.layout && !this.layout.cover && !(this.rect && this.rect.full)) this.relayout();
    this.mix = Math.min(1, this.mix + dt / this.fadeDur);
    // effets des gestes en cours
    const Gh = this.gesture && this.gesture.kind === 'hold' ? this.gesture : null;
    this.holdK += ((Gh ? Gh.p : 0) - (this.holdK || 0)) * Math.min(1, dt * 4);
    if (Gh) this.holdAt = [Gh.tx, Gh.ty];
    if (!(this.gesture && this.gesture.kind === 'drag')) this.nudge = (this.nudge || 0) * (1 - Math.min(1, dt * 5));
    this.sparks = (this.sparks || []).filter((p) => (p.t += dt) < p.life);
    if (Gh && g.holding && g.touchAt && Math.random() < dt * (6 + 30 * Gh.p)) this.sparks.push({ x: g.touchAt[0] + (Math.random() - 0.5) * 120 * U, y: g.touchAt[1] + (Math.random() - 0.5) * 60 * U, vy: -(60 + Math.random() * 120) * U, t: 0, life: 1.2 + Math.random() });
    if (this.kb) { const k = this.kb; k.t += dt; const e = ease(clamp(k.t / k.dur)); if (k.from) { this.cam.z = k.from.z + (k.to.z - k.from.z) * e; this.cam.x = k.from.x + (k.to.x - k.from.x) * e; this.cam.y = k.from.y + (k.to.y - k.from.y) * e; } else { this.cam.z = 1 + (k.z || 0.06) * e; } }
    if (this.insetImg) this.insetA = Math.min(1, this.insetA + dt * 1.2); else this.insetA = Math.max(0, this.insetA - dt * 1.5);
    for (const gh of this.ghosts) gh.a += (gh.target - gh.a) * Math.min(1, dt * 1.2);
    this.ghosts = this.ghosts.filter((gh) => gh.target > 0 || gh.a > 0.01);
    for (const d of this.dimmed) d.a = Math.min(1, d.a + dt * 0.8);
    const G = this.gesture;
    if (G && G.kind === 'hold') {
      G.p = g.holding ? Math.min(1, G.p + dt / G.dur) : Math.max(0, G.p - dt * G.decay);
      G.onP && G.onP(G.p);
      if (g.holding) { G.beat -= dt; if (G.beat <= 0) { G.beat = 0.95 - 0.45 * G.p; g.sfx.heartbeat(0.12 + 0.25 * G.p); g.haptic(6 + Math.round(10 * G.p)); } }
      if (G.p >= 1) { this.gesture = null; G.done(); }
    }
    if (this.vf) {
      this.vf.update(dt, { holding: g.holding && G && G.kind === 'photo', canFocus: !!(G && G.kind === 'photo' && this.vf.inFrame(G.tx, G.ty).d < 0.9) });
    }
    if (this.weather) this.weather.update(dt, 8);
    g.reflowUI();
  }

  drawLayers(g, L, rect, tilt, a, blur = 0) {
    if (!L || !L.length || a <= 0.005) return;
    g.save(); g.globalAlpha = a;
    if (rect && !rect.full) {
      // une case sur la page : ombre douce, légère rotation
      g.translate(rect.x + rect.w / 2, rect.y + rect.h / 2); g.rotate(tilt); g.translate(-rect.x - rect.w / 2, -rect.y - rect.h / 2);
      g.save(); g.globalAlpha = a * 0.35; g.fillStyle = '#2d2230'; g.filter = 'blur(18px)'; g.fillRect(rect.x + 14 * U, rect.y + 22 * U, rect.w, rect.h); g.restore();
      g.fillStyle = '#f4eee4'; g.fillRect(rect.x - 10 * U, rect.y - 10 * U, rect.w + 20 * U, rect.h + 20 * U);
    }
    for (const im of L) {
      const r = im.provisoire ? rect : { x: im.x, y: im.y, w: im.w, h: im.h };
      if (blur > 0.02) g.drawImage(blurred(im), r.x, r.y, r.w, r.h);
      if (blur < 0.98) { g.globalAlpha = a * (blur > 0.02 ? 1 - blur : 1); g.drawImage(im.c, r.x, r.y, r.w, r.h); g.globalAlpha = a; }
    }
    // les lumières de l'image respirent
    const L0 = L[0];
    if (rect && rect.full && !L0.provisoire) { const lm = lightMap(L0); if (lm) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * (this.lightA + 0.05 * Math.sin(this.game.time * 1.2)); g.drawImage(lm, 0, 0, W, H); g.globalCompositeOperation = 'source-over'; } }
    for (const gh of this.ghosts) { const r = gh.im.provisoire ? rect : gh.im; g.globalAlpha = a * gh.a; g.drawImage(sepia(gh.im), r.x, r.y, r.w, r.h); }
    for (const d of this.dimmed) { const [x, y] = [rect.x + d.rx * rect.w, rect.y + d.ry * rect.h], R = d.r * rect.w; const gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, `rgba(36,30,48,${0.72 * d.a})`); gr.addColorStop(1, 'rgba(36,30,48,0)'); g.globalAlpha = a; g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2); }
    g.restore();
  }

  draw(g) {
    g.fillStyle = '#e9e0d4'; g.fillRect(-W, -H, W * 3, H * 3);
    g.save();
    if (this.vf && this.vf.t > 0) this.vf.apply(g);
    else if (this.cam.z !== 1) { g.translate(W / 2, H / 2); g.scale(this.cam.z, this.cam.z); g.translate(-this.cam.x, -this.cam.y); }
    if (this.holdK > 0.003 && this.holdAt) { const [hx, hy] = this.holdAt, k = 1 + 0.07 * this.holdK; g.translate(hx, hy); g.scale(k, k); g.translate(-hx, -hy); }
    if (Math.abs(this.nudge || 0) > 0.5) { if (this.nudgeDir === 'up' || this.nudgeDir === 'down') g.translate(0, this.nudge); else g.translate(this.nudge, 0); }
    const blur = this.vf && this.vf.t > 0.5 ? 0.6 * (1 - this.vf.focus) : this.blur || 0;
    if (this.prev && this.mix < 1) this.drawLayers(g, this.prev.layers, this.prev.rect, this.prev.tilt, 1 - ease(this.mix));
    this.drawLayers(g, this.layers, this.rect, this.tilt, ease(this.mix), blur);
    if (this.flicker) { g.globalCompositeOperation = 'soft-light'; g.globalAlpha = this.flicker * (0.5 + 0.5 * Math.sin(this.game.time * 7) * Math.sin(this.game.time * 2.3)); g.fillStyle = '#8fb3ff'; g.fillRect(-W, -H, W * 3, H * 3); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    // le maintien réchauffe l'image
    if (this.holdK > 0.01) { g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.45 * this.holdK; g.fillStyle = '#ffb36b'; g.fillRect(-W, -H, W * 3, H * 3); g.restore(); }
    if (this.ink) g.drawImage(this.ink, 0, 0, W, H);
    if (this.fog) g.drawImage(this.fog, 0, 0, W, H);
    if (this.weather && this.weatherA) this.weather.draw(g, this.weatherA);
    g.restore();
    if (this.captureNext && this.vf) { this.captureNext = false; this.photoCanvas = this.vf.capture(this.game.canvas); }
    // vignette d'un visage (gros plan en médaillon)
    if (this.insetImg && this.insetA > 0.01) {
      const im = this.insetImg, a = im.aspect || im.w / im.h, v = this.vis(), vw = v.x1 - v.x0, vh = v.y1 - v.y0, r = this.rect;
      const left = this.insetSide === 'left';
      const marge = r && !r.full ? (left ? r.x - v.x0 : v.x1 - (r.x + r.w)) : 0;
      let h = vh * 0.4, w = h * a;
      if (marge > vw * 0.12 && w > marge * 0.86) { w = marge * 0.86; h = w / a; }
      if (h < vh * 0.26) { h = vh * 0.3; w = h * a; }
      const x = marge > vw * 0.12 && w <= marge * 0.9 ? (left ? v.x0 + (marge - w) / 2 : v.x1 - marge + (marge - w) / 2) : left ? v.x0 + vw * 0.04 : v.x1 - vw * 0.04 - w;
      const y = v.y1 - h - vh * 0.11;
      g.save(); g.globalAlpha = ease(this.insetA);
      g.translate(x + w / 2, y + h / 2); g.rotate(this.insetSide === 'left' ? -0.035 : 0.035); g.translate(-x - w / 2, -y - h / 2);
      g.fillStyle = 'rgba(40,30,45,0.3)'; g.fillRect(x + 10 * U, y + 16 * U, w, h);
      g.fillStyle = '#f6f0e6'; g.fillRect(x - 12 * U, y - 12 * U, w + 24 * U, h + 40 * U);
      g.drawImage(im.c, x, y, w, h); g.restore();
    }
    if (this.vf) this.vf.drawOverlay(g);
    if (this.extra) this.extra(g);
    // sous le doigt : un anneau qui se remplit, une lumière qui grandit, des poussières dorées
    const G = this.gesture, tp = this.game.touchAt;
    if (G && (G.kind === 'hold' || G.kind === 'drag') && this.game.holding && tp) {
      const p = G.p || 0, R = (70 + 30 * p) * U;
      g.save(); g.globalCompositeOperation = 'lighter'; glow(g, tp[0], tp[1], (140 + 260 * p) * U, '255,214,150', 0.25 + 0.4 * p); g.restore();
      g.save(); g.lineCap = 'round';
      g.strokeStyle = 'rgba(255,246,230,0.35)'; g.lineWidth = 6 * U; g.beginPath(); g.arc(tp[0], tp[1], R, 0, 6.283); g.stroke();
      g.strokeStyle = 'rgba(255,214,150,0.95)'; g.lineWidth = 8 * U; g.beginPath(); g.arc(tp[0], tp[1], R, -Math.PI / 2, -Math.PI / 2 + 6.283 * p); g.stroke();
      g.restore();
    }
    if (this.sparks.length) { g.save(); g.globalCompositeOperation = 'lighter'; for (const sp of this.sparks) glow(g, sp.x, sp.y + sp.vy * sp.t, 14 * U, '255,226,170', 0.7 * (1 - sp.t / sp.life)); g.restore(); }
  }
}
