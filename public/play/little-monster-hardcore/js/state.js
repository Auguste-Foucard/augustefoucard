// Sauvegarde automatique locale (v3 : journées, énergie, mémoire, machines) + méta (réglages).
// Les sauvegardes v2 (bac à sable) sont converties sans rien perdre d'important.
const KEY = 'lmhc.save.v3'; const OLD = 'lmhc.save.v2'; const META = 'lmhc.meta.v1';

export const freshMem = () => ({ first: Date.now(), throws: 0, hits: 0, pokes: 0, catches: 0, potions: 0, sleeps: 0, deprived: 0, debt: 0, dreams: 0, minis: 0, toys: {}, events: [], hide: 0, lastLine: {} });
export function fresh() {
  return { v: 3, pts: 0, earned: 0, trauma: 0, stage: 1, intro: false, day: 1, f: 0.04, energy: 3, free: 0, endless: false,
    owned: {}, placed: {}, pos: {}, potions: {}, mlv: {}, features: [], disc: {}, rec: {}, plays: {},
    obj: { day: 0, list: [] }, night: { slept: 0, woke: 0, seen: [] }, mem: freshMem(), events: {}, started: Date.now(), lastSeen: Date.now() };
}
function fill(s) { const b = fresh(); for (const k in b) if (s[k] === undefined) s[k] = b[k]; s.mem = { ...freshMem(), ...s.mem }; s.night = { ...b.night, ...s.night }; s.obj = { ...b.obj, ...s.obj }; return s; }
/** v2 → v3 : on garde objets, potions, stade, records, découvertes. Les points gonflés de l'ancienne économie sont convertis. */
function migrate(o) {
  const s = fresh(); for (const k of ['trauma', 'stage', 'intro', 'owned', 'placed', 'pos', 'potions', 'disc', 'rec', 'plays', 'started']) if (o[k] !== undefined) s[k] = o[k];
  s.legacy = { pts: o.pts || 0, earned: o.earned || 0 }; s.pts = Math.min(1500, Math.round((o.pts || 0) / 40)); s.earned = s.pts; s.intro = true; s.migrated = true;
  s.mem.throws = Math.round((o.earned || 0) / 60); s.lastSeen = o.lastSeen || Date.now(); return s;
}
export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null'); const o = JSON.parse(localStorage.getItem(OLD) || 'null');
    const empty = !s || (s.v === 3 && !s.earned && s.day <= 1 && !Object.keys(s.owned || {}).length && !s.trauma);
    if (o && o.v === 2 && !o.migratedTo3 && empty && (o.earned || o.trauma)) { const m = migrate(o); localStorage.setItem(KEY, JSON.stringify(m)); o.migratedTo3 = Date.now(); localStorage.setItem(OLD, JSON.stringify(o)); return m; }
    if (s && s.v === 3) return fill(s);
  } catch { /* stockage indisponible */ }
  return null;
}
export function save(s) { try { s.lastSeen = Date.now(); localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* stockage indisponible */ } }
export function wipe() { try { localStorage.removeItem(KEY); localStorage.removeItem(OLD); } catch { /* indisponible */ } }
export function loadMeta() { const b = { settings: { music: 0.6, sfx: 0.85, haptics: true, motion: true }, warned: false }; try { const m = JSON.parse(localStorage.getItem(META) || 'null'); if (m) { m.settings = { ...b.settings, ...m.settings }; return { ...b, ...m }; } } catch { /* indisponible */ } return b; }
export function saveMeta(m) { try { localStorage.setItem(META, JSON.stringify(m)); } catch { /* indisponible */ } }
