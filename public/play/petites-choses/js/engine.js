// Le cœur partagé : horloge, caméra, particules, chaleur intérieure, couleurs du monde, minuteries de mise en scène.
// La scène fait 400 × 860 unités (un téléphone en portrait) ; sur un écran plus large, le décor continue simplement.
import { Particles } from './light.js';
import { clamp, lerp } from './util.js';

export const STAGE = { w: 400, h: 860 };
export const G = {
  t: 0, dt: 0, W: 390, H: 844, HX: 0, dpr: 1, scale: 1,
  cam: { x: 200, y: 430, z: 1 }, camT: { x: 200, y: 430, z: 1 }, camK: 2,
  shake: 0,
  P: new Particles(2200),
  warm: 0, warmT: 0, // chaleur intérieure : jamais affichée, elle se voit et s'entend
  color: { or: 0, peche: 0, ciel: 0, sauge: 0, rose: 0 }, colorT: { or: 0, peche: 0, ciel: 0, sauge: 0, rose: 0 },
  idle: 0, // secondes sans geste utile (affiche les indices)
  scene: null, overlay: null, fade: 1, fadeT: 0,
  quality: 1,
};

// ---------- Mise en scène : petites attentes sur l'horloge du jeu ----------
let timers = [];
export const sleep = (s) => new Promise((r) => timers.push({ at: G.t + s, r }));
export const until = (fn) => new Promise((r) => timers.push({ fn, r, t0: G.t }));
export function tickTimers() {
  if (!timers.length) return; const keep = []; const done = [];
  for (const tm of timers) { let ok; try { ok = tm.fn ? tm.fn() : G.t >= tm.at; } catch (e) { ok = true; console.warn('until: condition en erreur, on continue', e); } if (ok) done.push(tm.r); else keep.push(tm); }
  timers = keep; for (const r of done) r();
}
/** Pour le garde-fou du metteur en scène : le script attend-il seulement des conditions (aucune minuterie en cours) ? */
export function waitState() { let u = 0, s = 0; for (const tm of timers) tm.fn ? u++ : s++; return { untils: u, sleeps: s }; }
/** Débloque la plus ancienne condition en attente (récupération automatique d'une scène figée). */
export function forceOldest() { let k = -1; for (let i = 0; i < timers.length; i++) if (timers[i].fn && (k < 0 || timers[i].t0 < timers[k].t0)) k = i; if (k < 0) return false; const [tm] = timers.splice(k, 1); tm.r(); return true; }
/** Quand on change de scène, les scripts en attente de l'ancienne sont simplement abandonnés. */
export function clearTimers() { timers = []; }

// ---------- Caméra ----------
export function camTo(x, y, z = 1, k = 2) { G.camT = { x, y, z }; G.camK = k; }
export function camSet(x, y, z = 1) { G.camT = { x, y, z }; G.cam = { x, y, z }; }
export function tickCam(dt) {
  const k = 1 - Math.exp(-G.camK * dt); const c = G.cam, T = G.camT;
  c.x = lerp(c.x, T.x, k); c.y = lerp(c.y, T.y, k); c.z = lerp(c.z, T.z, k); G.shake = Math.max(0, G.shake - dt * 3);
}
export const camScale = () => G.scale * G.cam.z;
export function toWorld(sx, sy) { const k = camScale(); return { x: (sx - G.W / 2) / k + G.cam.x, y: (sy - G.H / 2) / k + G.cam.y }; }
export function toScreen(wx, wy) { const k = camScale(); return { x: (wx - G.cam.x) * k + G.W / 2, y: (wy - G.cam.y) * k + G.H / 2 }; }
/** Rectangle du monde visible (pour étendre les décors sur les écrans larges). */
/** Rectangle du monde à couvrir de décor : tout le canevas, y compris la bande du bas qui passe sous les barres de
 *  Safari et derrière la zone de l'indicateur d'accueil (G.HX pixels sous la zone utile). */
export function view() { const k = camScale(); const hw = G.W / 2 / k, hh = G.H / 2 / k; return { x0: G.cam.x - hw, x1: G.cam.x + hw, y0: G.cam.y - hh, y1: G.cam.y + hh + (G.HX || 0) / k, ys: G.cam.y + hh }; } /* ys : le bas de la zone lisible */
/** Rectangle réellement lisible (pour placer des mots, viser un élément) : sans la bande cachée du bas. */
export function viewSafe() { const k = camScale(); const hw = G.W / 2 / k, hh = G.H / 2 / k; return { x0: G.cam.x - hw, x1: G.cam.x + hw, y0: G.cam.y - hh, y1: G.cam.y + hh, ys: G.cam.y + hh }; }

// ---------- Chaleur et couleurs ----------
export function warmTo(v) { G.warmT = clamp(Math.max(G.warmT, v), 0, 1); }
export function colorOn(key, v = 1) { G.colorT[key] = v; }
export function tickWorld(dt) {
  G.warm = lerp(G.warm, G.warmT, 1 - Math.exp(-0.6 * dt));
  for (const k in G.color) G.color[k] = lerp(G.color[k], G.colorT[k], 1 - Math.exp(-0.5 * dt));
}

// ---------- Sauvegarde ----------
const KEY = 'petiteschoses.save';
export const SAVE = { v: 1, beat: null, warm: 0, colors: {}, gom: [], stars: [], son: true, vib: true, sessions: 0 };
export function load() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.v === 1) Object.assign(SAVE, s); } catch { /* stockage indisponible */ } return SAVE; }
export function save() { try { SAVE.warm = G.warmT; SAVE.colors = { ...G.colorT }; localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch { /* stockage plein ou bloqué */ } }
export function wipe() { try { localStorage.removeItem(KEY); } catch { /* rien */ } }
export const hasGom = (id) => SAVE.gom.some((g) => g.id === id);
