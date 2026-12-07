// Interface éditoriale (DOM) : voix intérieure, cartons de chapitre, écran-titre, carnet, réglages.
// Peu d'éléments, beaucoup de vide ; aucune jauge, aucun score.
import { G, sleep } from './engine.js';

const $ = (s) => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
let root;
export function initUI() { root = $('#ui'); root.append(el('div', 'line'), el('div', 'card'), el('div', 'stamp')); }

let lineTok = 0;
/** Une phrase. kind : inner (voix intérieure) · child (écriture de l'enfant) · quiet (didascalie). */
export async function say(text, { kind = 'inner', hold, keep = false, pos = 'low' } = {}) {
  const box = root.querySelector('.line'); const tok = ++lineTok;
  box.className = `line ${kind} ${pos}`; box.innerHTML = '';
  const words = text.split(' '); words.forEach((w, i) => { const s = el('span', '', w + (i < words.length - 1 ? '&nbsp;' : '')); s.style.animationDelay = `${i * (kind === 'child' ? 0.16 : 0.12)}s`; box.append(s, document.createTextNode(' ')); });
  box.classList.add('on');
  const read = (kind === 'child' ? 0.16 : 0.12) * words.length + 0.6; await sleep(hold ?? read + Math.max(1.6, words.length * 0.24));
  if (!keep && tok === lineTok) { box.classList.remove('on'); await sleep(0.7); }
}
/** Changement de scène : la phrase en cours s'efface ; un carton ou une indication de moment restés affichés (leur attente a été abandonnée avec la scène) s'effacent aussi. */
export function hush() { lineTok++; for (const k of ['.line', '.card', '.stamp']) root.querySelector(k).classList.remove('on'); }

/** Carton de chapitre : numéro en petites capitales, titre en italique. */
export async function card(num, title, hold = 2.4) {
  const c = root.querySelector('.card'); c.innerHTML = `<div class="num">${num}</div><div class="ttl">${title}</div>`;
  /* l'écran est déjà noir (on change de scène) : le carton est là d'emblée, seuls ses mots arrivent ; sinon la scène suivante transparaît un instant derrière lui, le temps qu'il se fonce */
  if (G.fade > 0.9) { c.style.transition = 'none'; c.classList.add('on'); void c.offsetWidth; c.style.transition = ''; } else c.classList.add('on');
  await sleep(1.2 + hold); c.classList.remove('on'); await sleep(1.1);
}
/** Petite indication de moment (« le matin »), en haut de l'écran. */
export async function stamp(text, hold = 3.2) { const s = root.querySelector('.stamp'); s.textContent = text; s.classList.add('on'); await sleep(hold); s.classList.remove('on'); }

// ---------- Écran-titre ----------
export function titleScreen({ resume, onStart, onRestart }) {
  const t = el('div', 'title'); t.innerHTML = `<h1>Les petites choses</h1><p class="by">un jeu d'Auguste Foucard</p><div class="acts"></div><p class="tip">avec le son, c'est mieux</p>`;
  const acts = t.querySelector('.acts');
  const b = el('button', 'go', resume ? 'Reprendre' : 'Commencer'); b.onclick = () => onStart(); acts.append(b);
  if (resume) { const r = el('button', 'ghost', 'Recommencer depuis le début'); r.onclick = () => { if (confirm('Tout recommencer ? Le carnet sera vidé.')) onRestart(); }; acts.append(r); }
  root.append(t); requestAnimationFrame(() => t.classList.add('on'));
  return () => { t.classList.remove('on'); setTimeout(() => t.remove(), 1200); };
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
