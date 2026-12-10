// Réglages d'équilibrage vivants : valeurs par défaut, modifications du panneau de debug, sauvegarde locale.
import { GLOBAL_DEFAULTS } from './config.js';

const KEY = 'ddn.tuning.v1';
const clone = (o) => JSON.parse(JSON.stringify(o));

class Tuning {
  constructor() {
    this.global = { ...GLOBAL_DEFAULTS };
    this.defs = {};
    this.defaults = {};
    this.listeners = new Set();
    this.overrides = this.load();
    if (this.overrides.global) Object.assign(this.global, this.overrides.global);
  }
  load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
  }
  save() {
    const out = { global: {}, chars: {} };
    for (const k in this.global) if (this.global[k] !== GLOBAL_DEFAULTS[k]) out.global[k] = this.global[k];
    for (const id in this.defs) {
      const d = this.defs[id], def0 = this.defaults[id];
      const c = { stats: {}, kit: {} };
      for (const k in d.stats) if (d.stats[k] !== def0.stats[k]) c.stats[k] = d.stats[k];
      for (const s in d.kit) {
        const diff = {};
        for (const k in d.kit[s].params) if (d.kit[s].params[k] !== def0.kit[s][k]) diff[k] = d.kit[s].params[k];
        if (Object.keys(diff).length) c.kit[s] = diff;
      }
      if (Object.keys(c.stats).length || Object.keys(c.kit).length) out.chars[id] = c;
    }
    this.overrides = out;
    try { localStorage.setItem(KEY, JSON.stringify(out)); } catch {}
    this.listeners.forEach((f) => f());
  }
  register(def) {
    this.defs[def.id] = def;
    const kit = {};
    for (const s in def.kit) kit[s] = clone(def.kit[s].params || {});
    this.defaults[def.id] = { stats: clone(def.stats), kit };
    const o = this.overrides.chars && this.overrides.chars[def.id];
    if (o) {
      Object.assign(def.stats, o.stats || {});
      for (const s in o.kit || {}) if (def.kit[s]) Object.assign(def.kit[s].params, o.kit[s]);
    }
  }
  kit(id) { return this.defs[id].kit; }
  stats(id) { return this.defs[id].stats; }
  isModified() { const o = this.overrides; return !!(o && ((o.global && Object.keys(o.global).length) || (o.chars && Object.keys(o.chars).length))); }
  reset(id = null) {
    if (!id) Object.assign(this.global, GLOBAL_DEFAULTS);
    for (const cid in this.defs) {
      if (id && id !== cid) continue;
      const d = this.defs[cid], d0 = this.defaults[cid];
      Object.assign(d.stats, clone(d0.stats));
      for (const s in d.kit) Object.assign(d.kit[s].params, clone(d0.kit[s]));
    }
    this.save();
  }
  exportJSON() {
    this.save();
    return JSON.stringify(this.overrides, null, 2);
  }
  importJSON(txt) {
    const o = JSON.parse(txt);
    this.reset();
    if (o.global) Object.assign(this.global, o.global);
    for (const id in o.chars || {}) {
      const d = this.defs[id]; if (!d) continue;
      Object.assign(d.stats, o.chars[id].stats || {});
      for (const s in o.chars[id].kit || {}) if (d.kit[s]) Object.assign(d.kit[s].params, o.chars[id].kit[s]);
    }
    this.save();
  }
  onChange(f) { this.listeners.add(f); return () => this.listeners.delete(f); }
}

export const tuning = new Tuning();
