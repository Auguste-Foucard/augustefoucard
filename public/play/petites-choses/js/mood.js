// L'humeur de la petite créature, et la palette qui en découle. Au début presque monochrome (gris bleuté, feuilles
// ternes) ; à mesure qu'elle retrouve les petites choses, sa peau redevient pêche, son sweat mauve, ses feuilles corail.
import { G } from './engine.js';
import { clamp, lerp } from './util.js';

/** 0 = éteint, 1 = pleinement vivant. Dérivé de la chaleur intérieure du monde (G.warm), sauf forçage. */
export function moodK(force) { if (force != null) return force; return clamp((G.warm - 0.05) / 0.6, 0, 1); }

const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export function mix(a, b, t) { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',')})`; }
const DULL = { skin: '#aaa6ae', skinSh: '#7f7a88', hood: '#3b3a56', hoodDk: '#2e2d47', pants: '#24233c', leaf: '#7e8280', leafHi: '#a3a6a2', blush: '#9a8a98', foot: '#5b5768' };
const VIVID = { skin: '#f6caa1', skinSh: '#e09f84', hood: '#7a5f8f', hoodDk: '#5f4a74', pants: '#2c2850', leaf: '#f39a68', leafHi: '#ffd6a6', blush: '#f2877f', foot: '#8a6a7c' };
const cache = new Map();
/** Palette pour une humeur donnée (quantifiée pour rester légère). */
export function pal(m) { const k = Math.round(clamp(m, 0, 1) * 40); if (cache.has(k)) return cache.get(k); const t = k / 40; const e = t * t * (3 - 2 * t); const p = {}; for (const key in DULL) p[key] = mix(DULL[key], VIVID[key], e); cache.set(k, p); return p; }
