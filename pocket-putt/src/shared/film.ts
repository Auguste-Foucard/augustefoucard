/**
 * Replays. On ne garde que les tirs (quelques dizaines d'octets chacun) : la physique est déterministe, le téléphone les rejoue à l'identique.
 * Une mise à jour qui change la physique ou un parcours changerait aussi le résultat : chaque manche porte donc l'empreinte du moteur et du terrain, et un film qui ne correspond plus n'est plus proposé.
 */
import { course } from './courses.ts';
import type { Course } from './course.ts';
import { compile, forceOf, MODS, RESSORT, simulate, surfaceAt, type Act, type Params, type SimResult } from './physics.ts';
import { aside, type Match, type RoundRes, type Seg, type Slot } from './match.ts';

import type { Coup, Faits } from './titres.ts';

/** Un tir : manche, joueur, balle, tir, puis les autres balles et l'endroit sec d'où venait une balle à l'eau. */
export type Take = [round: number, s: number, x: number, y: number, tick: number, dx: number, dy: number, mods: number, o: NonNullable<Seg['o']>, h?: [number, number] | 0, /** zones au sol, cartes jouées en roulant, Ancrage */ e?: { z?: Seg['z']; a?: Act[]; k?: number; /** effets déjà sur sa balle */ f?: number }];
export type FilmSlot = Pick<Slot, 'uid' | 'name' | 'avatar' | 'ph' | 'ball' | 'lvl' | 'team' | 'P' | 'powers' | 'pres' | 'title' | 'gr'> & { bot?: 1 };
export interface Film { mode: Match['mode']; kind: Match['kind']; ts: number; /** rang de celui à qui appartient ce film */ me: number; slots: FilmSlot[]; courses: string[]; sig: string[]; wins: number[]; winner: number; /** chacun pour soi : classement final */ place?: number[]; /** gagnant de chaque manche */ res: number[]; /** résultat complet de chaque manche */ rs?: RoundRes[]; takes: Take[]; /** match de tournoi */ tour?: string; leg?: number; /** événement de la semaine */ sem?: Match['sem']; /** beau coup : ce qui le distingue */ tag?: string; /** beau coup : parcours de la rencontre et manche, pour retrouver le même décor */ look?: [string[], number] }
/** Ce que montre la liste, sans les tirs. */
export interface FilmCard { id: string; kind: 0 | 1; ts: number; mode: Match['mode']; course: string; tag?: string; win: boolean; score: string; vs: string; shots: number }

export const takeOf = (round: number, s: number, g: Seg): Take => {
  const k = g.shot, e = g.z || g.f || k.acts || k.anchor !== undefined ? { ...(g.z ? { z: g.z } : {}), ...(g.f ? { f: g.f } : {}), ...(k.acts ? { a: k.acts } : {}), ...(k.anchor === undefined ? {} : { k: k.anchor }) } : null;
  return [round, s, g.x, g.y, k.tick, k.dx, k.dy, k.mods, g.o ?? [], ...(g.h || e ? [g.h ?? 0] : []), ...(e ? [e] : [])] as unknown as Take;
};
export const segOf = (t: Take): Seg => ({ x: t[2], y: t[3], shot: { tick: t[4], dx: t[5], dy: t[6], mods: t[7], ...(t[10]?.a ? { acts: t[10].a } : {}), ...(t[10]?.k !== undefined ? { anchor: t[10].k } : {}) }, o: t[8], ...(t[9] ? { h: t[9] } : {}), ...(t[10]?.z ? { z: t[10].z } : {}), ...(t[10]?.f ? { f: t[10].f } : {}) });
/** Raz-de-marée : une onde, pas un tir. */
export const isWave = (t: Take) => !!(t[7] & MODS.tide);

const hash = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
const LAB: Course = { id: 'film-labo', name: '', theme: 'jardin', diff: 1, tip: '', limit: 60, outline: [[0, 0], [360, 0], [360, 600], [0, 600]], start: [180, 540], hole: [180, 90], bars: [{ a: [60, 300], b: [220, 260], r: 5, m: 'rail' }], bumps: [{ x: 250, y: 200, r: 17, m: 'spring' }], grounds: [{ s: 'sand', rect: [20, 380, 90, 90] }, { s: 'ice', rect: [250, 380, 90, 90] }, { s: 'water', rect: [20, 60, 60, 60] }], forces: [{ k: 'slope', rect: [130, 380, 90, 80], dir: [1, 0], f: 150 }] } as Course;
/** Balle de référence, figée : changer la courbe de force ou la Précision ne périme pas les replays, seul le moteur compte (chaque film garde les réglages de ses joueurs). */
const REF: Params = { vmax: 1090.8000000000002, aim: 60 / 3.5, capture: 385, brake: 1, bounce: 0.044, resist: 0.856, grip: 1 };
let engine = '';
/** Empreinte du moteur : quelques tirs de référence, au dixième de milliardième près. */
function engineSig(): string {
  // Les ressorts ont leur propre numéro (SPRINGS) : ici ils gardent leur réglage d'origine, pour ne périmer que les terrains qui en ont.
  if (engine) return engine; const now = { ...RESSORT }; Object.assign(RESSORT, { kick: 430, fade: 26, gain: 1.02, use: 0, low: 0 }); const cc = compile(LAB), P = REF, out: number[] = [];
  for (const [x, y, dx, dy, mods] of [[180, 540, 60, -900, 0], [60, 540, -80, -700, 0], [300, 540, 30, -980, MODS.bounce], [180, 540, -250, -800, MODS.oil], [60, 420, 300, -640, MODS.repel]] as const) { const r = simulate(cc, x, y, { tick: 40, dx, dy, mods }, P, { others: [{ k: 1, x: 200, y: 350, P }, { k: 2, x: 120, y: 200, P, rep: true }] }); out.push(r.x, r.y, r.end, r.bounces, ...r.others.flatMap((o) => [o.x, o.y])); }
  Object.assign(RESSORT, now); return (engine = hash(out.join()));
}
/** Version des obstacles mobiles : seuls les parcours qui en ont changent d'empreinte. */ const MOVERS = 'm2'; /** version des ressorts, de même */ const SPRINGS = 'r2';
const sauteur = (c: Course) => !!c.bumps?.some((b) => b.m === 'spring' || b.m === 'rubber') || !!c.solids?.some((s) => s.m === 'spring');
export const sigOf = (id: string) => `${engineSig()}.${hash(JSON.stringify(course(id)) + (course(id).movers ? MOVERS : '') + (sauteur(course(id)) ? SPRINGS : ''))}`;
/** Le film se rejoue-t-il encore à l'identique ? */
export const valid = (f: Film) => f.courses.every((id, i) => sigOf(id) === f.sig[i]);

const slot = (s: Slot): FilmSlot => ({ uid: s.uid, name: s.name, avatar: s.avatar, ...(s.ph ? { ph: s.ph } : {}), ball: s.ball, lvl: s.lvl, team: s.team, P: s.P, powers: s.powers, ...(s.pres ? { pres: s.pres } : {}), ...(s.title ? { title: s.title } : {}), ...(s.gr === undefined ? {} : { gr: s.gr }), ...(s.uid ? {} : { bot: 1 as const }) });
/** Toutes les manches, tie-break compris : le serveur le garde à part. */
const rounds = (m: Match) => (m.tie && !m.results.includes(m.tie) ? [...m.results, m.tie] : m.results);
export const filmOf = (m: Match, me: number, now: number): Film => ({ mode: m.mode, kind: m.kind, ts: now, me, slots: m.slots.map(slot), courses: m.courses, sig: m.courses.map(sigOf), wins: m.wins, winner: m.winner, ...(m.mode === 'ffa' && m.place ? { place: m.place } : {}), res: rounds(m).map((r) => r.win), rs: rounds(m), takes: m.film ?? [], ...(m.sem ? { sem: m.sem } : {}), ...(m.tour ? { tour: m.tour, leg: m.leg } : {}) });
export const rerun = (f: Pick<Film, 'slots' | 'courses'>, t: Take, record = false): SimResult => simulate(compile(course(f.courses[t[0]])), t[2], t[3], segOf(t).shot, f.slots[t[1]].P, { record, others: aside(f.slots, segOf(t)), t: f.slots[t[1]].team, home: t[9] || undefined, areas: t[10]?.z });

/** Résultats des tirs déjà recalculés : replays, beaux coups et titres secrets regardent les mêmes. */
const seen = new WeakMap<Take, SimResult>();
const once = (f: Pick<Film, 'slots' | 'courses'>, t: Take) => { let r = seen.get(t); if (!r) seen.set(t, (r = rerun(f, t))); return r; };
/** Ce qui est arrivé au joueur `i` dans une rencontre terminée : de quoi reconnaître un exploit, ou un beau raté. `gap` : adversaire le mieux classé moins lui ; `elo` : son classement après. */
export function facts(f: Film, i: number, o: { win: boolean; used: number; gap: number; elo: number; now: number; title: string }): Faits {
  const me = f.slots[i], foe = (k: number) => f.slots[k].team !== me.team, shots: Coup[] = [], n = new Map<number, number>(); let victim = 0, gifted = 0;
  for (const t of f.takes) {
    const c = course(f.courses[t[0]]), s = t[1], r = once(f, t); if (s !== i) { const q = r.others.find((x) => x.k === i); if (q && foe(s)) { if (q.killed || q.water) victim++; if (q.holed) gifted++; } continue; }
    if (isWave(t)) continue;
    const k = (n.get(t[0]) ?? 0) + 1; n.set(t[0], k); if (c.tie) continue; const h = [c.hole, ...(c.hole2 ? [c.hole2] : [])], to = (x: number, y: number) => Math.min(...h.map((q) => Math.hypot(q[0] - x, q[1] - y))), on = r.holed || r.water ? '' : surfaceAt(c, r.x, r.y), l = (g: (x: SimResult['others'][number]) => boolean) => r.others.filter(g).length;
    shots.push({ p: forceOf((Math.hypot(t[5], t[6]) / 1000) * me.P.vmax), n: k, bounces: r.bounces, wet: r.water, holed: r.holed, lip: r.events.some((e) => e.k === 'lip' && e.b === undefined), d0: to(t[2], t[3]), d1: r.holed ? 0 : to(r.x, r.y), far: Math.hypot(r.x - t[2], r.y - t[3]), sand: on === 'sand', ice: on === 'ice', portal: r.events.some((e) => e.k === 'portal' && e.b === undefined),
      hit: l((x) => x.hit && foe(x.k)), sunk: l((x) => x.water && foe(x.k)), kill: l((x) => !!x.killed && foe(x.k)), gift: l((x) => x.holed && foe(x.k)), oops: l((x) => (x.water || !!x.killed) && !foe(x.k)), help: l((x) => x.holed && !foe(x.k)) });
  }
  const R = f.rs ?? [], rs = R.filter((r) => !r.tie), tb = R.find((r) => r.tie && !r.dec), foes = f.slots.filter((s) => s.team !== me.team), card = rs.flatMap((r) => r.order.filter((q) => q.s === i).map((q) => ({ shots: q.shots, holed: q.t !== null }))), z = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: 'numeric', day: 'numeric', month: 'numeric', year: 'numeric', hourCycle: 'h23' }).formatToParts(o.now).map((p) => [p.type, Number(p.value)]));
  const far = tb && tb.teams[me.team] >= 0 && tb.teams[me.team] < 5e3 ? Math.min(...tb.teams.filter((d, t) => t !== me.team && d >= 0)) : NaN;
  return { shots, win: o.win, mode: f.mode, real: foes.some((s) => s.uid), mate: f.slots.some((s, k) => k !== i && s.team === me.team && !!s.uid), mine: f.wins[me.team], theirs: Math.max(...f.wins.filter((_, t) => t !== me.team)), rounds: rs.map((r) => (r.win < 0 ? 0 : r.win === me.team ? 1 : -1)), card, hio: card.filter((q) => q.holed && q.shots === 1).length, used: o.used, gap: o.gap, elo: o.elo,
    tie: Number.isFinite(far) && far < 5e3 ? tb!.teams[me.team] - far : null, foeIn: rs.some((r) => r.order.some((q) => foe(q.s) && q.t !== null)), victim, gifted, twin: foes.some((s) => s.title === o.title && o.title !== 'Apprenti'), clone: foes.some((s) => s.ball === me.ball && s.ball !== 'atlas'), hour: z.hour, day: z.day, month: z.month, wday: new Date(Date.UTC(z.year, z.month - 1, z.day)).getUTCDay() };
}

/** Les plus beaux coups d'un joueur dans une rencontre : trou en un, longue distance, rebonds, élimination. */
export function highlights(f: Film, i: number): { score: number; film: Film }[] {
  const out: { score: number; film: Film }[] = [], n = new Map<number, number>();
  for (const t of f.takes) {
    if (t[1] !== i || isWave(t)) continue; const k = (n.get(t[0]) ?? 0) + 1; n.set(t[0], k); const c = course(f.courses[t[0]]); if (c.tie) continue;
    const r = once(f, t), kills = r.others.filter((o) => o.killed && f.slots[o.k].team !== f.slots[i].team).length, wet = r.others.filter((o) => o.water && f.slots[o.k].team !== f.slots[i].team).length, far = Math.hypot(t[2] - c.hole[0], t[3] - c.hole[1]);
    if (!r.holed && !kills && !wet) continue;
    const score = Math.round((r.holed ? 10 + (k === 1 ? 45 : 0) + Math.min(6, r.bounces) * 7 + far / 14 : 0) + kills * 38 + wet * 34 + (c.size && r.holed ? 6 : 0)); if (score < 36) continue;
    const tag = r.holed && k === 1 ? 'Trou en un' : kills ? 'Élimination' : wet ? 'À l’eau !' : r.bounces > 2 ? `${r.bounces} rebonds` : far > 260 ? 'De très loin' : 'Beau coup';
    out.push({ score, film: { ...f, me: i, takes: [[0, ...t.slice(1)] as Take], courses: [f.courses[t[0]]], look: [f.courses, t[0]], sig: [f.sig[t[0]]], res: [], rs: [], wins: f.wins.map(() => 0), winner: -1, tag } });
  }
  return out.sort((a, b) => b.score - a.score);
}
export function cardOf(id: string, kind: 0 | 1, f: Film): FilmCard {
  const mine = f.slots[f.me].team; return { id, kind, ts: f.ts, mode: f.mode, course: f.courses[0], ...(f.tag ? { tag: f.tag } : {}), win: f.winner === mine, score: f.mode === 'ffa' ? '' : [f.wins[mine], ...f.wins.filter((_, k) => k !== mine)].join(' – '), vs: f.slots.filter((s) => s.team !== mine).map((s) => s.name).join(', '), shots: f.takes.filter((t) => !isWave(t)).length };
}
