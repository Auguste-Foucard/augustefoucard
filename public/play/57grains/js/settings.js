/* Lecture de la configuration + réglages de démonstration du mode commerçant. */
import base from '../config.js';

export const STORE_KEY = 'playshop.57grains.demo-settings.v1';
export const PREFS_KEY = 'playshop.57grains.prefs.v1';

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
export function merge(a, b) {
  const out = Array.isArray(a) ? a.slice() : { ...a };
  if (!isObj(b)) return out;
  for (const k of Object.keys(b)) {
    if (isObj(b[k]) && isObj(a?.[k])) out[k] = merge(a[k], b[k]);
    else if (b[k] !== undefined && b[k] !== null && b[k] !== '') out[k] = b[k];
  }
  return out;
}

export function readOverrides() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) || 'null') || {};
  } catch {
    return {};
  }
}
export function writeOverrides(o) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(o));
  } catch {}
}
export function clearOverrides() {
  try {
    localStorage.removeItem(STORE_KEY);
  } catch {}
}

export function loadConfig() {
  const cfg = merge(base, readOverrides());
  cfg.game.duration = clamp(+cfg.game.duration || 30, 10, 120);
  cfg.game.target = clamp(Math.round(+cfg.game.target || 57), 5, 300);
  return cfg;
}
export const baseConfig = base;

export function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

/** Remplace {target} {duration} {n} {mascot} dans un texte. */
export function fill(text, cfg, extra = {}) {
  return String(text).replace(/\{(\w+)\}/g, (m, k) => {
    if (k in extra) return extra[k];
    if (k === 'target') return cfg.game.target;
    if (k === 'duration') return cfg.game.duration;
    if (k === 'mascot') return cfg.brand.mascot;
    return m;
  });
}

export function applyPalette(pal, root = document.documentElement) {
  for (const [k, v] of Object.entries(pal)) root.style.setProperty('--' + k, v);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', pal.paper);
}

export function prefs() {
  try {
    return JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
  } catch {
    return {};
  }
}
export function savePrefs(p) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ ...prefs(), ...p }));
  } catch {}
}

/** Logo HTML (typographique ou image). */
export function logoHTML(cfg) {
  if (cfg.brand.logoImage) return `<span class="logo"><img src="${cfg.brand.logoImage}" alt="${esc(cfg.brand.name)}"></span>`;
  const l = cfg.brand.logo || {};
  return `<span class="logo" role="img" aria-label="${esc(cfg.brand.name)}">${l.sup ? `<sup>${esc(l.sup)}</sup>` : ''}<span>${esc(l.word || cfg.brand.name)}</span></span>`;
}
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
