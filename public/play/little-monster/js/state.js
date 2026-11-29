// Sauvegarde locale (automatique) et méta-progression (fins découvertes, réglages) qui survit au « recommencer ».
const KEY = 'littlemonster.save.v1';
const META = 'littlemonster.meta.v1';

export function freshToday() {
  return { pet: 0, feed: 0, play: 0, sleep: 0, gift: 0, reassure: 0, anomaly: 0, power: 0, care: 0, any: 0,
    used: {}, eventDone: false, objDone: false, petGain: 0, freeFood: 3, fed: 0, shadows: false, eclipse: false, spawned: 0, souvenirSpawned: false };
}

export function freshSave() {
  return {
    v: 1, name: 'Mochi', named: false, day: 1, hour: 8, started: Date.now(), lastSeen: Date.now(),
    stats: { happy: 68, energy: 80, trust: 35, fear: 12, corruption: 0, affection: 25 },
    maxLevel: 1, stars: 15, frags: 0,
    inv: { biscuit: 2, ruban: 0 }, owned: { balle: true }, toy: 'balle', decor: {}, shelf: [],
    tree: {}, features: [], hue: 0, roomAlt: 0, cracks: 0,
    flags: {}, later: [], journal: [], souvenirs: [], anomaliesTotal: 0,
    mem: { pets: 0, feeds: 0, plays: 0, gifts: 0, reassures: 0, powers: {}, lastGift: null, yesterdayPower: false, yesterdayCare: 0 },
    today: freshToday(), neglectStreak: 0, neglectTotal: 0, powerUsedEver: false, ending: null,
  };
}

export function load() {
  try { const raw = localStorage.getItem(KEY); if (!raw) return null; const s = JSON.parse(raw); if (!s || s.v !== 1) return null;
    const base = freshSave(); // complète les champs ajoutés par une mise à jour
    for (const k in base) if (s[k] === undefined) s[k] = base[k];
    s.today = Object.assign(freshToday(), s.today); s.mem = Object.assign(base.mem, s.mem); s.stats = Object.assign(base.stats, s.stats);
    return s;
  } catch { return null; }
}
let timer = 0;
export function save(s, now = false) {
  if (!s) return; clearTimeout(timer);
  const write = () => { try { s.lastSeen = Date.now(); localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* stockage plein ou privé */ } };
  if (now) write(); else timer = setTimeout(write, 400);
}
export function wipe() { try { localStorage.removeItem(KEY); } catch { /* indisponible */ } }

export function loadMeta() {
  const base = { endings: {}, runs: 0, settings: { music: 0.6, sfx: 0.8, haptics: true, motion: true } };
  try { const m = JSON.parse(localStorage.getItem(META) || 'null'); if (m) { m.settings = Object.assign(base.settings, m.settings); return Object.assign(base, m); } } catch { /* indisponible */ }
  return base;
}
export function saveMeta(m) { try { localStorage.setItem(META, JSON.stringify(m)); } catch { /* indisponible */ } }
