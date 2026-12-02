// La palette suit l'émotion : chaque « humeur » est un jeu de couleurs vers lequel le monde glisse doucement.
import { hex, mixc, lerp, ease } from './util.js';

const M = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? hex(v) : v]));
export const MOODS = {
  // seul : bleu nuit, indigo, violet — doux, jamais noir
  nuit: M({ top: '#23284d', mid: '#3e3f6e', low: '#7d6f9c', far: '#555584', midH: '#4a4978', near: '#413f6c', ground: '#383660', fore: '#252344', neb1: '#9a88c6', neb2: '#6c82bf', accent: '#F3C078', mote: '#d6d0ff', star: '#f2efff', wash: '#8f86aa', exposure: 1 }),
  // la rencontre : premières touches dorées
  rencontre: M({ top: '#2c2f58', mid: '#544c80', low: '#b08ca6', far: '#6e6293', midH: '#625785', near: '#574d7a', ground: '#4c4470', fore: '#2c284a', neb1: '#c6a6b4', neb2: '#8f86aa', accent: '#F3C078', mote: '#ffe3b6', star: '#fff4dc', wash: '#c6a6b4', exposure: 1.05 }),
  // l'amour : rose poudré, or, ambre, lavande
  amour: M({ top: '#463f70', mid: '#8a77a6', low: '#f2c4b4', far: '#a88cb2', midH: '#977ba2', near: '#856d94', ground: '#766088', fore: '#46395a', neb1: '#f3c6c8', neb2: '#c9b6e2', accent: '#FFD08A', mote: '#ffe2cc', star: '#fff3e2', wash: '#f0b8b0', exposure: 1.12 }),
  // l'attachement : le contraste se creuse
  attache: M({ top: '#272c4c', mid: '#474c70', low: '#857a97', far: '#5b5d7e', midH: '#505271', near: '#474866', ground: '#3f405b', fore: '#262739', neb1: '#8f86aa', neb2: '#5d6d8f', accent: '#d9b27a', mote: '#cfc6dc', star: '#e2deef', wash: '#7d7896', exposure: 0.92 }),
  // la rupture : bleu froid, gris, lumière presque éteinte
  rupture: M({ top: '#121827', mid: '#222a40', low: '#465063', far: '#30384a', midH: '#2a3142', near: '#252b3b', ground: '#202534', fore: '#10131c', neb1: '#3c485e', neb2: '#2a3548', accent: '#8a96a8', mote: '#8f9ab3', star: '#aeb6c8', wash: '#3c485e', exposure: 0.68 }),
  // ce qu'il reste : un monde délavé
  vide: M({ top: '#252935', mid: '#3c414f', low: '#6b6f7f', far: '#4b4f5d', midH: '#434755', near: '#3c3f4c', ground: '#353843', fore: '#1e2027', neb1: '#5a5f70', neb2: '#454b5c', accent: '#b8b2a6', mote: '#b0b2c0', star: '#cdd0da', wash: '#6b6f7f', exposure: 0.82 }),
  // moi aussi : des couleurs nouvelles, plus personnelles (sarcelle, sauge, pêche)
  renouveau: M({ top: '#284760', mid: '#4d7d86', low: '#ecc59c', far: '#5d8885', midH: '#537a77', near: '#496e6b', ground: '#42625f', fore: '#284240', neb1: '#a8e0c8', neb2: '#f2b49a', accent: '#FFC98A', mote: '#d6f6e6', star: '#f8fff8', wash: '#a8d8c0', exposure: 1.12 }),
  // l'horizon, à la fin : une aube
  aube: M({ top: '#46578a', mid: '#9a89b8', low: '#ffcaa0', far: '#a089b0', midH: '#8e79a3', near: '#796790', ground: '#695981', fore: '#3e3357', neb1: '#F3C078', neb2: '#C6A6B4', accent: '#FFF0B0', mote: '#fff2d6', star: '#fffaf0', wash: '#ffcaa0', exposure: 1.15 }),
};

export class Palette {
  constructor(name = 'nuit') { this.name = name; this.c = this.copy(MOODS[name]); this.from = this.copy(this.c); this.to_ = MOODS[name]; this.t = 1; this.dur = 1; }
  copy(p) { const o = {}; for (const k in p) o[k] = Array.isArray(p[k]) ? p[k].slice() : p[k]; return o; }
  to(name, sec = 4) { this.name = name; this.from = this.copy(this.c); this.to_ = MOODS[name]; this.t = 0; this.dur = Math.max(0.01, sec); }
  // mélange de deux humeurs (ex. 'amour' teinté de 'attache')
  blend(a, b, k, sec = 2) { const A = MOODS[a], B = MOODS[b], o = {}; for (const key in A) o[key] = Array.isArray(A[key]) ? mixc(A[key], B[key], k) : lerp(A[key], B[key], k); this.from = this.copy(this.c); this.to_ = o; this.t = 0; this.dur = sec; }
  update(dt) {
    if (this.t >= 1) return;
    this.t = Math.min(1, this.t + dt / this.dur);
    const e = ease(this.t);
    for (const k in this.to_) this.c[k] = Array.isArray(this.to_[k]) ? mixc(this.from[k], this.to_[k], e) : lerp(this.from[k], this.to_[k], e);
  }
}
