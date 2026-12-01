// Sauvegarde automatique locale (v4 : MIMO) + réglages. Les sauvegardes précédentes (v2, v3) sont converties :
// on garde jours, pièces, records, mémoire et équipements qui existent encore ; ce qui a été retiré est remboursé.
import { START_PTS, levelOf } from './data.js';
const KEY = 'mimo.save.v4'; const OLD3 = 'lmhc.save.v3'; const OLD2 = 'lmhc.save.v2'; const META = 'mimo.meta.v1'; const OLDMETA = 'lmhc.meta.v1';

export const freshMem = () => ({ first: Date.now(), throws: 0, hits: 0, pokes: 0, catches: 0, fetches: 0, sleeps: 0, deprived: 0, debt: 0, dreams: 0, minis: 0, broken: 0, shipped: 0, events: [], lastLine: {} });
export function fresh() {
  return { v: 4, pts: START_PTS, earned: 0, lvl: 1, day: 1, f: 0.04, endless: false, intro: false, trust: 70, free: 0, room: 'chambre', hints: {},
    owned: {}, mlv: {}, pos: {}, disc: {}, rec: {}, plays: {}, night: { slept: 0, woke: 0, seen: [] }, mem: freshMem(), events: {},
    dummy: { parts: null, built: 0 }, factory: { shipped: 0, earned: 0 }, started: Date.now(), lastSeen: Date.now() };
}
function fill(s) { const b = fresh(); for (const k in b) if (s[k] === undefined) s[k] = b[k]; s.mem = { ...freshMem(), ...s.mem }; s.night = { ...b.night, ...s.night }; s.hints = s.hints || {}; s.dummy = { ...b.dummy, ...s.dummy }; s.factory = { ...b.factory, ...s.factory }; if (!s.lvl || s.lvl < levelOf(s.earned)) s.lvl = levelOf(s.earned); delete s.energy; delete s.obj; return s; }

/** Prix des anciens objets (pour le remboursement). */
const OLD_PRICE = { cube: 80, trampoline: 160, ventilo: 220, canon: 320, aimant: 380, gravite: 500, gants: 260, main: 300, combo: 420, chaise: 450, anomalies: 400, distorsion: 650, gravgen: 800, portail: 1000, synthe: 900,
  p_rebond: 30, p_geant: 45, p_plume: 50, p_fissure: 160, p_eclats: 220 };
const OLD_UP = { chaise: [450, 900], anomalies: [350, 700], distorsion: [500, 1000], gravgen: [600, 1200], portail: [700, 1400], synthe: [600, 1200] };

function fromV3(o) {
  const s = fresh(); for (const k of ['pts', 'earned', 'day', 'f', 'endless', 'intro', 'disc', 'rec', 'plays', 'started']) if (o[k] !== undefined) s[k] = o[k];
  s.mem = { ...freshMem(), ...(o.mem || {}), events: (o.mem?.events || []).slice(-10) };
  const own = o.owned || {}; let refund = 0;
  if (own.balle) s.owned.ballon = true; if (own.boxe) s.owned.sac = true; if (own.baseball || own.batte) s.owned.batte = true; if (own.basket || own.panier) s.owned.panier = true;
  for (const id of Object.keys(own)) if (own[id] && OLD_PRICE[id]) { refund += OLD_PRICE[id]; const ups = OLD_UP[id]; const lv = o.mlv?.[id] || 1; if (ups) for (let i = 0; i < lv - 1; i++) refund += ups[i]; }
  for (const [id, q] of Object.entries(o.potions || {})) refund += (OLD_PRICE[id] || 0) * (q || 0);
  s.pts = Math.round((s.pts || 0) + refund); s.legacy = { refund, removed: Object.keys(own).filter((id) => OLD_PRICE[id]).length };
  s.trust = Math.round(Math.max(30, 70 - Math.min(35, (o.trauma || 0) / 40) - (o.mem?.deprived || 0) * 3)); s.migrated = true; s.lastSeen = o.lastSeen || Date.now();
  s.lvl = levelOf(s.earned || 0); return s;
}
function fromV2(o) { return fromV3({ ...o, day: 1, pts: Math.min(1500, Math.round((o.pts || 0) / 40)), earned: 0 }); }

export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.v === 4 && (s.earned || s.day > 1 || Object.keys(s.owned).length)) return fill(s);
    const o3 = JSON.parse(localStorage.getItem(OLD3) || 'null'); if (o3 && o3.v === 3 && !o3.toMimo && (o3.earned || o3.day > 1 || o3.trauma)) { const m = fromV3(o3); localStorage.setItem(KEY, JSON.stringify(m)); o3.toMimo = Date.now(); localStorage.setItem(OLD3, JSON.stringify(o3)); return m; }
    const o2 = JSON.parse(localStorage.getItem(OLD2) || 'null'); if (o2 && o2.v === 2 && !o2.toMimo && (o2.earned || o2.trauma)) { const m = fromV2(o2); localStorage.setItem(KEY, JSON.stringify(m)); o2.toMimo = Date.now(); localStorage.setItem(OLD2, JSON.stringify(o2)); return m; }
    if (s && s.v === 4) return fill(s);
  } catch { /* stockage indisponible */ }
  return null;
}
export function save(s) { try { s.lastSeen = Date.now(); localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* stockage indisponible */ } }
export function wipe() { try { localStorage.removeItem(KEY); } catch { /* indisponible */ } }
export function loadMeta() { const b = { settings: { music: 0.6, sfx: 0.85, haptics: true, motion: true }, warned: false }; try { const m = JSON.parse(localStorage.getItem(META) || localStorage.getItem(OLDMETA) || 'null'); if (m) { m.settings = { ...b.settings, ...m.settings }; return { ...b, ...m }; } } catch { /* indisponible */ } return b; }
export function saveMeta(m) { try { localStorage.setItem(META, JSON.stringify(m)); } catch { /* indisponible */ } }
