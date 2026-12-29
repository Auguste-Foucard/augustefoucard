// Aides d'interface : icônes, images de dés, feuille modale.
import { dieSprite, drawFace, PAD } from '../render/dice.js';
import { drawEnemy } from '../render/enemies.js';
import { ENEMIES } from '../data/enemies.js';
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const fr = (n, d = 0) => n.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });

const P = {
  bolt: '<path d="M13 2 5 13.5h5.5L10 22l8.5-12H13z" fill="currentColor" stroke="none"/>',
  heart: '<path d="M12 20.5C-1 11 5.5 3 12 8c6.5-5 13 3 0 12.500z" fill="currentColor" stroke="none"/>',
  gem: '<path d="M7 4h10l4.5 5.500L12 21 2.5 9.500z" fill="currentColor" stroke="none"/><path d="M2.5 9.500h19M9 9.500l3 11M15 9.500l-3 11" stroke="#fff" stroke-opacity=".6" stroke-width="1.2"/>',
  pause: '<path d="M8.5 6v12M15.5 6v12" stroke-width="3.4"/>', play: '<path d="M8 5.500v13l11-6.500z" fill="currentColor"/>',
  lock: '<rect x="5.5" y="11" width="13" height="9" rx="2.5" fill="currentColor" stroke="none"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>',
  check: '<path d="m5.5 12.5 4.5 4.5 9-10"/>', close: '<path d="M6.5 6.500l11 11M17.5 6.500l-11 11"/>',
  sound: '<path d="M4 10v4h3.500l4.5 4V6L7.5 10z" fill="currentColor"/><path d="M15.5 9.200a4 4 0 0 1 0 5.600M18 6.800a7.5 7.5 0 0 1 0 10.4"/>',
  mute: '<path d="M4 10v4h3.500l4.5 4V6L7.5 10z" fill="currentColor"/><path d="m16 10 4.5 4.500M20.5 10 16 14.5"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="2.2"/><rect x="13" y="4" width="7" height="7" rx="2.2"/><rect x="4" y="13" width="7" height="7" rx="2.2"/><rect x="13" y="13" width="7" height="7" rx="2.2"/>',
  steps: '<path d="M4 19h4.500v-5H14V9h6"/><circle cx="19" cy="5" r="1.4" fill="currentColor"/>',
  die: '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="9" cy="15" r="1.4" fill="currentColor"/><circle cx="15" cy="9" r="1.4" fill="currentColor"/>',
  range: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="9" stroke-dasharray="3 3.3"/>',
  rate: '<path d="m5 6 6 6-6 6M13 6l6 6-6 6"/>', power: '<path d="M12 20V6M6 11.5 12 5l6 6.5"/>',
  shatter: '<path d="M12 3v18M4.2 7.500l15.6 9M19.8 7.500l-15.6 9"/>',
  merge: '<rect x="3.5" y="8.5" width="7" height="7" rx="2"/><rect x="13.5" y="8.5" width="7" height="7" rx="2" fill="currentColor"/>',
  chain: '<circle cx="7" cy="16" r="3.5"/><circle cx="15.5" cy="8.5" r="5"/>',
  kin: '<rect x="4" y="9" width="6.5" height="6.5" rx="2" fill="currentColor"/><rect x="13.5" y="9" width="6.5" height="6.5" rx="2" fill="currentColor"/><path d="M7 5.500h10M7 19h10"/>',
  solo: '<rect x="8.5" y="8.5" width="7" height="7" rx="2" fill="currentColor"/><path d="M4 7V4h3M17 4h3v3M20 17v3h-3M7 20H4v-3"/>',
  swarm: '<g fill="currentColor" stroke="none"><circle cx="7" cy="7" r="2"/><circle cx="14" cy="6" r="2"/><circle cx="18" cy="12" r="2"/><circle cx="6" cy="14" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="13" cy="18" r="2"/></g>',
  peak: '<path d="m3.5 18.5 6-11 4 6.5 2.5-3.5 4.5 8z"/>',
  luck: '<rect x="4" y="4" width="16" height="16" rx="5"/><path d="m12 8 1.2 2.800L16 12l-2.8 1.200L12 16l-1.2-2.800L8 12l2.8-1.200z" fill="currentColor"/>',
  cheap: '<circle cx="12" cy="12" r="8.5"/><path d="M8 12h8"/>', slot: '<rect x="4" y="4" width="16" height="16" rx="5" stroke-dasharray="4 3"/><path d="M12 9v6M9 12h6"/>',
  save: '<path d="M5 13h14v5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM12 3v7M9 7.500l3 3 3-3"/>',
  boss: '<path d="M8 4h8l5 5v6l-5 5H8l-5-5V9z"/><path d="m8 10 2.5 1M16 10l-2.5 1"/>',
  execute: '<path d="M5 19 19 5M14 5h5v5M5 14v5h5"/>',
  spread: '<circle cx="12" cy="12" r="3" fill="currentColor"/><circle cx="5" cy="6" r="1.6"/><circle cx="19" cy="7" r="1.6"/><circle cx="17" cy="19" r="1.6"/><circle cx="5.5" cy="18" r="1.6"/>',
  star: '<path d="m12 3.5 2.5 5.6 6 .6-4.6 4 1.4 6L12 16.500l-5.3 3.2 1.4-6-4.6-4 6-.6z" fill="currentColor"/>',
  energy: '', deck: '', lives: '', reroll: '<path d="M19 12a7 7 0 1 1-2-5M17.5 3v4.500H13"/>', map: '<path d="M4 6h11a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h11"/>',
};
P.energy = P.bolt; P.lives = P.heart; P.deck = P.die;
export const icon = (n) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;

// <i data-die="impact:3:48"> et <i data-foe="tank:48"> sont remplacés par leur dessin.
export const die = (id, level = 1, size = 48, locked = false, trait = '', mood = '') => `<i class="die" data-die="${id}:${level}:${size}:${locked ? 1 : ''}:${trait || ''}:${mood}" style="--z:${size}px"></i>`;
export const foe = (type, size = 44) => `<i class="foe" data-foe="${type}:${size}" style="width:${size}px;height:${size}px"></i>`;
export function hydrate(root) {
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  for (const el of $$('[data-die]', root)) {
    const [id, lv, size, locked, trait, mood] = el.dataset.die.split(':');
    const src = dieSprite(id, +lv, +size, dpr, !!locked), cv = document.createElement('canvas');
    cv.width = src.width; cv.height = src.height; const c = cv.getContext('2d'); c.drawImage(src, 0, 0);
    if (!locked) { c.translate(src.width / 2, src.height / 2); drawFace(c, id, src.width / PAD, { trait, mood: mood || 'idle', look: 1.2, gaze: 0.5 }); }
    el.replaceChildren(cv);
  }
  for (const el of $$('[data-foe]', root)) {
    const [type, size] = el.dataset.foe.split(':'), cv = document.createElement('canvas');
    cv.width = cv.height = size * dpr;
    const c = cv.getContext('2d'); c.scale(dpr, dpr);
    drawEnemy(c, { type, def: ENEMIES[type], phase: 2 }, size / 2, size * 0.48, { r: size * 0.29, t: 0.2 });
    el.replaceChildren(cv);
  }
}

// Feuille modale unique : contenu HTML, actions par data-act.
let handler = null, onClose = null, before = null;
export const sheetOpen = () => $('#sheet').classList.contains('on');
export function openSheet(html, actions = {}, { close = null, kind = '' } = {}) {
  const s = $('#sheet'), body = $('#sheet .body');
  if (!sheetOpen()) before = document.activeElement;
  s.className = `on ${kind}`; s.inert = false;
  body.innerHTML = (close ? `<button class="x" data-act="close" aria-label="Fermer">${icon('close')}</button>` : '') + html;
  hydrate(body); body.scrollTop = 0;
  handler = actions; onClose = close;
  $('#app').inert = true;
  body.focus({ preventScroll: true });
}
export function closeSheet() { $('#sheet').className = ''; $('#sheet').inert = true; $('#app').inert = false; handler = onClose = null; before?.focus?.({ preventScroll: true }); }
export function dismissSheet() { if (onClose) { const f = onClose; closeSheet(); f(); return true; } return false; }
$('#sheet').addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) { if (!e.target.closest('.body')) dismissSheet(); return; }
  if (b.dataset.act === 'close') return dismissSheet();
  handler?.[b.dataset.act]?.(b.dataset.arg, b);
});
export function shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
