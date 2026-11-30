// Sauvegarde automatique locale (v2 : refonte bac à sable) + méta (réglages) qui survit à une remise à zéro.
const KEY = 'lmhc.save.v2'; const META = 'lmhc.meta.v1';

export function fresh() {
  return { v: 2, pts: 0, earned: 0, level: 1, trauma: 0, stage: 1, intro: false, owned: {}, placed: {}, pos: {}, potions: {}, disc: {}, rec: {}, plays: {}, started: Date.now(), lastSeen: Date.now() };
}
export function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!s || s.v !== 2) return null; const b = fresh(); for (const k in b) if (s[k] === undefined) s[k] = b[k]; return s; } catch { return null; }
}
export function save(s) { try { s.lastSeen = Date.now(); localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* stockage indisponible */ } }
export function wipe() { try { localStorage.removeItem(KEY); } catch { /* indisponible */ } }
export function loadMeta() { const b = { settings: { music: 0.6, sfx: 0.85, haptics: true, motion: true }, warned: false }; try { const m = JSON.parse(localStorage.getItem(META) || 'null'); if (m) { m.settings = { ...b.settings, ...m.settings }; return { ...b, ...m }; } } catch { /* indisponible */ } return b; }
export function saveMeta(m) { try { localStorage.setItem(META, JSON.stringify(m)); } catch { /* indisponible */ } }
