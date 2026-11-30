// Sauvegarde automatique locale + méta (réglages, cycles terminés) qui survit au « recommencer ».
const KEY = 'lmhc.save.v1'; const META = 'lmhc.meta.v1';

export const freshToday = () => ({ uses: 0, used: [], fams: {}, newPowers: 0, combos: 0, anoms: 0, ups: 0, touches: 0, rooms: {}, objDone: false, spawned: 0, charges: null });
export function freshSave() {
  return {
    v: 1, day: 1, xp: 0, pts: 0, owned: { potion: 0, murmure: 0 }, discovered: {}, combos: {}, features: [], hue: 0, crystals: 0, cracks: 0, sigilDay: 0, sigil: 0,
    gilded: false, wallEyes: false, starsGone: 0, room: 'chambre', roomsSeen: { chambre: true }, later: [], journal: [], spirits: [], fusions: {}, cycle: 1, neant: false,
    mem: { uses: {}, first: null, yesterday: [], touches: 0 }, today: freshToday(), started: Date.now(), lastSeen: Date.now(), warned: false, maxLevel: 1,
  };
}
export function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!s || s.v !== 1) return null; const b = freshSave(); for (const k in b) if (s[k] === undefined) s[k] = b[k]; s.today = { ...freshToday(), ...s.today }; s.mem = { ...b.mem, ...s.mem }; return s; } catch { return null; }
}
let timer = 0;
export function save(s, now) { clearTimeout(timer); const w = () => { try { s.lastSeen = Date.now(); localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* stockage indisponible */ } }; if (now) w(); else timer = setTimeout(w, 500); }
export function wipe() { try { localStorage.removeItem(KEY); } catch { /* indisponible */ } }
export function loadMeta() { const b = { settings: { music: 0.6, sfx: 0.85, haptics: true, motion: true, quality: 'auto', horror: 'cauchemar' }, cycles: 0, warned: false }; try { const m = JSON.parse(localStorage.getItem(META) || 'null'); if (m) { m.settings = { ...b.settings, ...m.settings }; return { ...b, ...m }; } } catch { /* indisponible */ } return b; }
export function saveMeta(m) { try { localStorage.setItem(META, JSON.stringify(m)); } catch { /* indisponible */ } }
