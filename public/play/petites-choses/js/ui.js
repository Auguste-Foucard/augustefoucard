// Interface éditoriale (DOM) : voix intérieure, cartons de chapitre, écran-titre, carnet, réglages.
// Peu d'éléments, beaucoup de vide ; aucune jauge, aucun score.
import { G, sleep, toScreen } from './engine.js';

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
  const w = waiter; if (!w) return false; const free = !G.scene?.hint;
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
  box.style.bottom = lift ? `${lift}px` : '';
  if (voice && voice[0]) box.append(el('div', 'who', `<i></i>${voice[0]}`)); else if (hero) box.append(el('div', 'who me', SPROUT));
  const p = el('div', 'txt'); box.append(p);
  const step = kind === 'child' ? 0.16 : 0.1; const words = text.split(' ');
  const spans = words.map((w, i) => { const s = el('span', '', w); s.style.animationDelay = `${0.15 + i * step}s`; p.append(s, document.createTextNode(' ')); return s; });
  box.append(el('div', 'next'));
  box.classList.add('on');
  const reveal = 0.15 + step * words.length + 0.5;
  G.talk = { who: other ? 'other' : quoted && hero ? 'hero' : spoken ? 'write' : 'think', until: G.t + reveal, name: voice?.[0] };
  const live = () => tok === lineTok;
  /* 1. les mots arrivent (un toucher les montre tous d'un coup) */
  let shown = false; const showAll = () => { if (shown) return; shown = true; spans.forEach((s) => { s.style.animationDelay = '0s'; s.style.animationDuration = '0.25s'; }); if (G.talk) G.talk.until = Math.min(G.talk.until, G.t + 0.3); };
  await new Promise((r) => { waiter = { ready: false, resolve: r, reveal: () => { showAll(); waiter = null; r(); } }; sleep(reveal).then(() => { if (waiter && !waiter.ready && waiter.resolve === r) { waiter = null; r(); } }); });
  if (!live()) return;
  /* 2. le temps de lire */
  const auto = G.autoLines || wait === false || (wait == null && (!spoken || !!G.scene?.hint));
  /* durée totale d'affichage (mots compris) : celle voulue par la scène, jamais moins que le temps de lire */
  const total = Math.max(hold ?? 0, reading(text) * (kind === 'child' ? 1.25 : 1));
  if (auto) {
    await new Promise((r) => { waiter = { ready: true, resolve: r }; sleep(G.autoLines ? Math.max(0.2, (hold ?? total) - reveal) : Math.max(0.6, total - reveal + 0.3)).then(() => { if (waiter?.resolve === r) { waiter = null; r(); } }); });
  } else {
    await sleep(0.35); if (!live()) return; box.classList.add('wait');
    await new Promise((r) => { waiter = { ready: true, resolve: r }; });
  }
  if (!live()) return;
  if (G.talk) G.talk = null;
  if (!keep) { box.classList.remove('on', 'wait'); await sleep(0.55); }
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
  m.innerHTML = `<h1 aria-label="${T}">${[...T].map((c, i) => `<span style="animation-delay:${0.35 + i * 0.055}s">${c === ' ' ? '&nbsp;' : c}</span>`).join('')}</h1>
    <svg class="orn" viewBox="0 0 160 16" aria-hidden="true"><path d="M4 8 H62 M98 8 H156" /><path d="M80 13 C72 10 71 3 80 2 C89 3 88 10 80 13 Z M80 13 V6" /></svg>`;
  const B = {}; const mk = (k, label, aria) => { const b = el('button', 'mb ' + k, `<span class="cap">${label}</span>`); b.setAttribute('aria-label', aria);
    b.addEventListener('pointerdown', () => onPress(k)); b.addEventListener('click', () => onGo(k)); m.append(b); B[k] = b; };
  mk('flower', resume ? 'Reprendre' : 'Commencer', resume ? 'Reprendre l’histoire' : 'Commencer l’histoire');
  if (resume) mk('book', 'recommencer', 'Recommencer l’histoire depuis le début');
  mk('star', 'réglages', 'Réglages');
  root.append(m); requestAnimationFrame(() => m.classList.add('on'));
  return {
    place(P) { m.style.setProperty('--k', P.k.toFixed(3)); for (const k in B) { const q = P[k]; if (q) B[k].style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px)`; } },
    leave() { m.classList.add('away'); for (const k in B) B[k].disabled = true; },
    close() { m.classList.remove('on'); setTimeout(() => m.remove(), 1400); },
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
