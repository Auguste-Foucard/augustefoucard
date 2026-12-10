// Progression locale : victoires par personnage, skins choisis/débloqués, réglages.
const KEY = 'ddn.save.v1';

const DEFAULT = {
  wins: {},            // id personnage -> victoires (déverrouille des skins purement cosmétiques)
  skin: {},            // id personnage -> skin choisi
  settings: { sfx: 0.8, music: 0.55, quality: 'auto', shake: 1, vibration: true, touch: 'auto', hints: true },
  seenIntro: false,
};

function load() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY)) || {};
    return { ...DEFAULT, ...o, settings: { ...DEFAULT.settings, ...(o.settings || {}) } };
  } catch { return JSON.parse(JSON.stringify(DEFAULT)); }
}

export const save = {
  data: load(),
  write() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch {} },
  wins(id) { return this.data.wins[id] || 0; },
  addWin(id) {
    const before = this.wins(id);
    this.data.wins[id] = before + 1;
    this.write();
    return before;
  },
  isUnlocked(def, skinId) {
    const s = def.skins.find((k) => k.id === skinId);
    return !!s && this.wins(def.id) >= (s.unlock || 0);
  },
  skinOf(def) {
    const id = this.data.skin[def.id];
    return id && this.isUnlocked(def, id) ? id : def.skins[0].id;
  },
  setSkin(def, id) { this.data.skin[def.id] = id; this.write(); },
  get settings() { return this.data.settings; },
  set(k, v) { this.data.settings[k] = v; this.write(); },
};
