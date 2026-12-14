// Interface éditoriale (DOM) : voix intérieure, cartons de chapitre, écran-titre, carnet, réglages.
// Peu d'éléments, beaucoup de vide ; aucune jauge, aucun score.
import { G, sleep, until, toScreen } from './engine.js';

const $ = (s) => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
let root;
export function initUI() { root = $('#ui'); root.append(el('div', 'line'), el('div', 'card'), el('div', 'stamp')); }

let lineTok = 0;
/* Qui parle, scène par scène (les répliques entre guillemets « » placées « en haut » ou en voix « quiet » sont celles
 * de l'autre personnage). Un prénom et une couleur discrète ; le personnage, lui, est signalé par sa petite pousse. */
const VOICES = {
  retrouvailles: ['Nélya', '#f4afc0'], plante: ['Nélya', '#f4afc0'], bulles: ['La petite', '#ffc7a1'], fruits: ['Mme Rose', '#f3a487'],
  gateau: ['M. Bernard', '#c3d3b4'], couchant: ['Maman', '#f6cf8f'], chien: ['La maîtresse de Cookie', '#a9cdef'],
};
const SPROUT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21v-8"/><path d="M12 13c-1-4-4.5-6-8-5.5C4.6 11 8 13.6 12 13z"/><path d="M12 12c.8-3.6 3.8-5.6 7.6-5.2C19 10 16 12.4 12 12z"/></svg>';
/* Les tests automatiques (navigateur piloté) n'attendent pas qu'on touche l'écran pour avancer. */
G.autoLines = !!navigator.webdriver;
let waiter = null; /* la réplique affichée attend un toucher : { ready, resolve, reveal } */
const reading = (text) => 1 + text.length * 0.06;
/** Toucher l'écran pendant une réplique : la fait apparaître d'un coup, ou la congédie si elle était lue.
 *  Renvoie true si le toucher est « consommé » (rien d'autre n'attendait le joueur à ce moment-là). */
export function lineTap() {
  /* seule une réplique qui attend le joueur garde le toucher pour elle ; une pensée qui passe le laisse aussi au geste en cours
   * (peindre, marcher…), sinon un trait sur deux se perdait quand une pensée apparaissait au milieu du geste */
  const w = waiter; if (!w) return false; const free = !!w.hard && !G.scene?.hint && !G.scene?.busyHands;
  if (!w.ready) { w.reveal(); return free; }
  waiter = null; w.resolve(); return free;
}
/** Une phrase. kind : inner (voix intérieure) · child (écriture de l'enfant) · quiet (une autre voix).
 *  Toutes les phrases s'écrivent au même endroit, dans le tiers bas de l'écran : le regard ne fait plus l'aller-retour.
 *  Les répliques (entre « ») et l'écriture de l'enfant restent jusqu'à ce qu'on touche l'écran ; les pensées s'effacent
 *  d'elles-mêmes après un temps de lecture confortable (un toucher les fait avancer plus tôt).
 *  who : 'hero' | 'other' | nom affiché ; wait : forcer (ou non) l'attente du toucher. */
export async function say(text, { kind = 'inner', hold, keep = false, pos = 'low', who, wait } = {}) {
  const box = root.querySelector('.line'); const tok = ++lineTok; if (waiter) { const w = waiter; waiter = null; w.resolve(); }
  const quoted = /^\s*«/.test(text);
  const other = who === 'other' || (who == null && quoted && (pos === 'high' || kind === 'quiet'));
  const hero = !other && kind !== 'child' && (who == null || who === 'hero');
  const voice = typeof who === 'string' && who !== 'hero' && who !== 'other' ? [who, '#f3d5a9'] : other ? VOICES[G.sceneName] || ['', '#f3d5a9'] : null;
  const spoken = other || quoted || kind === 'child';
  box.className = `line ${other ? 'other' : kind === 'quiet' ? 'inner' : kind} ${spoken ? 'spoken' : 'thought'}`; box.innerHTML = '';
  box.style.setProperty('--vc', voice ? voice[1] : '#f3d5a9');
  /* la zone reste dans le tiers bas ; si le personnage y est lui-même (allongé dans l'herbe…), elle se pose juste au-dessus de lui */
  let lift = 0; try { const H = G.scene?.h || G.scene?.hero; if (H?.J && H.head) { const hd = H.head(); const top = toScreen(hd.x, hd.y - 46 * (H.s || 1)).y; if (top > G.H * 0.66 && top < G.H) lift = Math.max(0, G.H - top + 2); } } catch (e) { lift = 0; }
  /* lineAbove (une scène le demande) : la phrase flotte au-dessus de la tête du personnage, loin des herbes et des fleurs du bas */
  try { const H = G.scene?.h || G.scene?.hero; if (G.scene?.lineAbove && H?.J && H.head) { const hd = H.head(); const top = toScreen(hd.x, hd.y - 50 * (H.s || 1)).y; lift = Math.max(lift, G.H - top + 52); } } catch (e) { /* rien */ }
  box.style.bottom = lift ? `${lift}px` : '';
  if (voice && voice[0]) box.append(el('div', 'who', `<i></i>${voice[0]}`)); else if (hero) box.append(el('div', 'who me', SPROUT));
  const p = el('div', 'txt'); box.append(p);
  const step = kind === 'child' ? 0.16 : 0.1; const words = text.split(' ');
  const spans = words.map((w, i) => { const s = el('span', '', w); s.style.animationDelay = `${0.15 + i * step}s`; p.append(s, document.createTextNode(' ')); return s; });
  box.append(el('div', 'next'), el('div', 'tapme', 'touche pour continuer'));
  box.classList.add('on');
  const reveal = 0.15 + step * words.length + 0.5;
  G.talk = { who: other ? 'other' : quoted && hero ? 'hero' : spoken ? 'write' : 'think', until: G.t + reveal, name: voice?.[0] };
  const live = () => tok === lineTok;
  /* 1. les mots arrivent (un toucher les montre tous d'un coup) */
  let shown = false; const showAll = () => { if (shown) return; shown = true; spans.forEach((s) => { s.style.animationDelay = '0s'; s.style.animationDuration = '0.25s'; }); if (G.talk) G.talk.until = Math.min(G.talk.until, G.t + 0.3); };
  const hard = !(G.autoLines || wait === false || (wait == null && (!spoken || !!G.scene?.hint)));
  await new Promise((r) => { waiter = { ready: false, hard, resolve: r, reveal: () => { showAll(); waiter = null; r(); } }; sleep(reveal).then(() => { if (waiter && !waiter.ready && waiter.resolve === r) { waiter = null; r(); } }); });
  if (!live()) return;
  /* 2. le temps de lire */
  const auto = G.autoLines || wait === false || (wait == null && (!spoken || !!G.scene?.hint));
  /* durée totale d'affichage (mots compris) : celle voulue par la scène, jamais moins que le temps de lire */
  const total = Math.max(hold ?? 0, reading(text) * (kind === 'child' ? 1.25 : 1));
  if (auto) {
    await new Promise((r) => { waiter = { ready: true, resolve: r }; sleep(G.autoLines ? Math.max(0.2, (hold ?? total) - reveal) : Math.max(0.6, total - reveal + 0.3)).then(() => { if (waiter?.resolve === r) { waiter = null; r(); } }); });
  } else {
    await sleep(0.35); if (!live()) return; box.classList.add('wait');
    /* jamais bloquant : l'étoile invite à toucher, puis brille davantage (3 s), puis deux mots (6 s) ; la réplique finit par avancer seule (11 s) */
    await new Promise((r) => { waiter = { ready: true, hard: true, resolve: r }; const w = waiter;
      sleep(3).then(() => { if (waiter === w) box.classList.add('nudge'); }); sleep(6).then(() => { if (waiter === w) box.classList.add('ask'); });
      sleep(11).then(() => { if (waiter === w) { waiter = null; r(); } });
      /* en accéléré (doigt resté posé), la réplique avance d'elle-même, une fois lue : au moins une seconde de vraie lecture */
      const r0 = performance.now(), g0 = G.t; until(() => waiter !== w || ((G.ff || 1) > 1.4 && G.t - g0 >= Math.max(0.5, total - reveal) && performance.now() - r0 > 1000)).then(() => { if (waiter === w) { waiter = null; r(); } }); });
    box.classList.remove('nudge', 'ask');
  }
  if (!live()) return;
  if (G.talk) G.talk = null;
  if (!keep) { box.classList.remove('on', 'wait', 'nudge', 'ask'); await sleep(0.55); }
}
/** Changement de scène : la phrase en cours s'efface ; un carton ou une indication de moment restés affichés (leur attente a été abandonnée avec la scène) s'effacent aussi. */
export function hush() { lineTok++; G.talk = null; if (waiter) { const w = waiter; waiter = null; w.resolve(); } for (const k of ['.line', '.card', '.stamp']) root.querySelector(k).classList.remove('on'); }

/** Carton de chapitre : numéro en petites capitales, titre en italique. */
export async function card(num, title, hold = 2.4) {
  const c = root.querySelector('.card'); c.innerHTML = `<div class="num">${num}</div><div class="ttl">${title}</div>`;
  /* l'écran est déjà noir (on change de scène) : le carton est là d'emblée, seuls ses mots arrivent ; sinon la scène suivante transparaît un instant derrière lui, le temps qu'il se fonce */
  if (G.fade > 0.9) { c.style.transition = 'none'; c.classList.add('on'); void c.offsetWidth; c.style.transition = ''; } else c.classList.add('on');
  await sleep(1.2 + hold); c.classList.remove('on'); await sleep(1.1);
}
/** Petite indication de moment (« le matin »), en haut de l'écran. */
export async function stamp(text, hold = 3.2) { const s = root.querySelector('.stamp'); s.textContent = text; s.classList.add('on'); await sleep(hold); s.classList.remove('on'); }

// ---------- Écran d'accueil ----------
/** Le titre (lettres qui arrivent une à une) et, posés sur le décor dessiné, les trois gestes : la fleur (commencer,
 *  reprendre), le carnet (recommencer), l'étoile (réglages). Des zones de toucher transparentes, avec leur légende. */
export function menuUI({ resume, onPress, onGo }) {
  const m = el('div', 'menu'); const T = 'Les petites choses';
  const ICON = {
    flower: '<svg viewBox="0 0 32 32" aria-hidden="true"><g class="pet">' + [0, 72, 144, 216, 288].map((a) => `<ellipse cx="16" cy="9.2" rx="4.6" ry="6.6" transform="rotate(${a} 16 16)"/>`).join('') + '</g><circle class="core" cx="16" cy="16" r="3.6"/></svg>',
    book: '<svg viewBox="0 0 32 32" aria-hidden="true"><path class="cv" d="M8.5 6.5 Q16 5.6 23.6 6.4 L24.2 25.6 Q16 26.4 8.2 25.7 Z"/><path class="ln" d="M11.8 6.6 L11.6 25.6 M14.6 12 Q18.6 11.6 21 12.1 M14.6 15.4 Q18 15.1 20.4 15.5"/><path class="mk" d="M19.6 25.6 L19.8 29.4 L21.2 28 L22.4 29.4 L22.3 25.5"/></svg>',
    star: '<svg viewBox="0 0 32 32" aria-hidden="true"><path class="st" d="M16 4.5 C17 12.5 19.5 15 27.5 16 C19.5 17 17 19.5 16 27.5 C15 19.5 12.5 17 4.5 16 C12.5 15 15 12.5 16 4.5 Z"/></svg>',
  };
  m.innerHTML = `<header><h1 aria-label="${T}">${[...T].map((c, i) => `<span style="animation-delay:${0.3 + i * 0.05}s">${c === ' ' ? '&nbsp;' : c}</span>`).join('')}</h1>
    <svg class="orn" viewBox="0 0 160 16" aria-hidden="true"><path d="M4 8 H62 M98 8 H156" /><path d="M80 13 C72 10 71 3 80 2 C89 3 88 10 80 13 Z M80 13 V6" /></svg></header>
    <nav class="acts"><div class="row"></div></nav>`;
  const nav = m.querySelector('.acts'), row = m.querySelector('.row'); const B = {};
  const mk = (k, label, aria, cls, parent) => {
    const b = el('button', `mb ${cls} ${k}`, `<svg class="frame" aria-hidden="true"></svg><span class="ic">${ICON[k]}</span><span class="lb">${label}</span>`); b.setAttribute('aria-label', aria);
    const off = () => b.classList.remove('press');
    b.addEventListener('pointerdown', () => { b.classList.remove('ping'); void b.offsetWidth; b.classList.add('press', 'ping'); onPress(k); });
    b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
    b.addEventListener('click', () => onGo(k)); (parent || nav).append(b); B[k] = b; return b;
  };
  nav.insertBefore(mk('flower', resume ? 'Reprendre' : 'Commencer', resume ? 'Reprendre l’histoire' : 'Commencer l’histoire', 'go', nav), row);
  if (resume) mk('book', 'Recommencer', 'Recommencer l’histoire depuis le début', 'sec', row);
  mk('star', 'Réglages', 'Réglages', 'sec', row);
  root.append(m);
  /* le contour de chaque bouton, tracé « à la main » : une pilule dont le trait tremble un peu, repassé deux fois */
  const frame = (b, seed) => {
    const w = b.offsetWidth, h = b.offsetHeight; if (!w || !h) return; let r = seed * 9301 + 49297; const R = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    const path = (j, sh) => { const rad = h / 2 - 1.5, pts = []; const L = 2 * (w - 2 * rad - 3) + 2 * Math.PI * rad, n = Math.max(28, Math.round(L / 9));
      for (let i = 0; i < n; i++) { let u = (i / n) * L; const sx = w - 2 * rad - 3; let x, y;
        if (u < sx) { x = 1.5 + rad + u; y = 1.5; } else if ((u -= sx) < Math.PI * rad) { const a = -Math.PI / 2 + u / rad; x = w - 1.5 - rad + Math.cos(a) * rad; y = h / 2 + Math.sin(a) * rad; }
        else if ((u -= Math.PI * rad) < sx) { x = w - 1.5 - rad - u; y = h - 1.5; } else { u -= sx; const a = Math.PI / 2 + u / rad; x = 1.5 + rad + Math.cos(a) * rad; y = h / 2 + Math.sin(a) * rad; }
        pts.push([x + (R() - 0.5) * j + sh, y + (R() - 0.5) * j]); }
      let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`; for (let i = 1; i <= n; i++) { const p = pts[i % n], q = pts[(i + 1) % n]; d += ` Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${((p[0] + q[0]) / 2).toFixed(1)} ${((p[1] + q[1]) / 2).toFixed(1)}`; } return d; };
    const f = b.querySelector('.frame'); f.setAttribute('viewBox', `0 0 ${w} ${h}`);
    f.innerHTML = `<path class="bg" d="${path(0.6, 0)}"/><path class="ln a" d="${path(1.3, 0)}"/><path class="ln b" d="${path(1.6, 0.6)}"/>`;
  };
  const draw = () => Object.values(B).forEach((b, i) => frame(b, 3 + i * 7));
  requestAnimationFrame(() => { draw(); m.classList.add('on'); }); document.fonts?.ready?.then(draw);
  let lastW = 0; const ro = () => { if (innerWidth !== lastW) { lastW = innerWidth; draw(); } }; addEventListener('resize', ro);
  return {
    /** Où dessiner l'illustration : entre le bas du titre et le haut de la zone des boutons (pixels écran). */
    rects() { const h = m.querySelector('header').getBoundingClientRect(), n = nav.getBoundingClientRect(); return { top: h.bottom, bottom: n.top }; },
    /** Le centre d'un bouton (pixels écran), pour y faire naître les étincelles. */
    center(k) { const r = B[k]?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; },
    leave() { m.classList.add('away'); for (const k in B) B[k].disabled = true; },
    close() { removeEventListener('resize', ro); m.classList.remove('on'); setTimeout(() => m.remove(), 1400); },
  };
}
/** Une question posée doucement (oui / non), en bas de l'écran. */
export function confirmSheet(title, sub, yes, no) {
  return new Promise((res) => { const s = el('div', 'sheet ask'); s.append(el('div', 'h', title), el('p', 'sub', sub));
    const end = (v) => { s.classList.remove('on'); setTimeout(() => s.remove(), 500); res(v); };
    const y = el('button', 'tog plain danger', `<span>${yes}</span>`); y.onclick = () => end(true); const n = el('button', 'close', no); n.onclick = () => end(false);
    s.append(y, n); root.append(s); requestAnimationFrame(() => s.classList.add('on')); });
}

// ---------- Bouton du carnet ----------
let cbtn;
export function carnetButton(show, onClick) {
  if (!cbtn) { cbtn = el('button', 'carnet-btn', `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 5.5h15.5a2 2 0 0 1 2 2v17a2 2 0 0 1-2 2H8z" /><path d="M11.5 5.5v21" /><circle cx="18.5" cy="13" r="3.2" /><path d="M16 20.5h6" /></svg>`); cbtn.setAttribute('aria-label', 'Ouvrir le carnet'); root.append(cbtn); }
  if (onClick) cbtn.onclick = onClick; cbtn.classList.toggle('on', show);
}
export function pulseCarnet() { if (!cbtn) return; cbtn.classList.remove('pulse'); void cbtn.offsetWidth; cbtn.classList.add('pulse'); }

// ---------- Réglages (dans le carnet) ----------
export function settingsSheet(S, { onSon, onVib, onRestart, onClose }) {
  const s = el('div', 'sheet'); const row = (label, on, fn) => { const b = el('button', 'tog' + (on ? ' on' : ''), `<span>${label}</span><i></i>`); b.onclick = () => { b.classList.toggle('on'); fn(b.classList.contains('on')); }; return b; };
  s.append(el('div', 'h', 'Réglages'), row('Son', S.son, onSon), row('Vibrations', S.vib, onVib));
  const fs = el('button', 'tog plain', '<span>Plein écran</span>'); fs.onclick = () => { const d = document.documentElement; (d.requestFullscreen || d.webkitRequestFullscreen)?.call(d)?.catch?.(() => {}); }; if (document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen) s.append(fs);
  const rs = el('button', 'tog plain danger', '<span>Tout recommencer</span>'); rs.onclick = () => { if (confirm('Tout recommencer ? Le carnet sera vidé.')) onRestart(); }; s.append(rs);
  const x = el('button', 'close', 'Fermer'); x.onclick = () => { s.classList.remove('on'); setTimeout(() => s.remove(), 500); onClose?.(); }; s.append(x);
  root.append(s); requestAnimationFrame(() => s.classList.add('on'));
}
export function closeBtn(show, onClick) {
  let b = root.querySelector('.close-x'); if (!b) { b = el('button', 'close-x', '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'); b.setAttribute('aria-label', 'Fermer'); root.append(b); }
  if (onClick) b.onclick = onClick; b.classList.toggle('on', show);
}
export function gearBtn(show, onClick) {
  let b = root.querySelector('.gear'); if (!b) { b = el('button', 'gear', 'réglages'); root.append(b); }
  if (onClick) b.onclick = onClick; b.classList.toggle('on', show);
}
