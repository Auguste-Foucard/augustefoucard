/**
 * Comportement des adversaires virtuels, tir par tir, sur de vraies rencontres jouées par le moteur du jeu.
 * Usage : node scripts/bots.mjs [secondes par niveau] ; NIVEAUX=1500,2500 pour n'en mesurer que certains. N'écrit rien.
 */
import { fork } from 'node:child_process'; import { availableParallelism } from 'node:os';
import { RIVALS } from '../src/shared/rivals.ts'; import { passives, BALL, params, statsOf } from '../src/shared/data.ts'; import { newMatch, pickCourses, playOut, ROUNDS } from '../src/shared/match.ts'; import { facts, filmOf } from '../src/shared/film.ts'; import { distAt, nav } from '../src/shared/ai.ts';
import { course } from '../src/shared/courses.ts'; import { compile, spread } from '../src/shared/physics.ts'; import { clear } from '../src/shared/ai.ts';
const LEVELS = (process.env.NIVEAUX ?? '900,1200,1500,1800,2100,2500,3000').split(',').map(Number), SEC = Number(process.argv[2] ?? 60);
const near = (r) => [...RIVALS].sort((a, b) => Math.abs(a.r - r) - Math.abs(b.r - r)).slice(0, 8), P = (q) => params(statsOf(q.up, q.ball, q.blvl), passives(q.ball, q.blvl));
const slot = (q, team) => ({ uid: null, name: q.name, avatar: '', ball: q.ball, lvl: q.blvl, team, P: P(q), powers: [], bot: { diff: 1, profile: q.profile, r: q.r, id: q.id } });
/** Une rencontre : les tirs de chacun, ses résultats par trou, et l'écart du départage. */
function game(a, b) {
  const m = newMatch({ id: Math.random().toString(36), room: '', mode: 'duel', kind: 'friendly', std: false, bo: ROUNDS, mort: true, slots: [slot(a, 0), slot(b, 1)], courses: pickCourses(ROUNDS, null, Math.random) }), g = playOut(m, Math.random); while (!g.next().done);
  const f = filmOf(m, 0, 0), lines = []; for (const t of f.takes) { const c = course(f.courses[t[0]]); if (c.tie) continue; const cc = compile(c), h = cc.holes.map((q) => [Math.hypot(q[0] - t[2], q[1] - t[3]), clear(cc, t[2], t[3], q[0], q[1])]); (lines[t[1]] ??= []).push(h.some((q) => q[1]) ? Math.min(...h.filter((q) => q[1]).map((q) => q[0])) : 0); }
  return { w: m.winner, s: [0, 1].map((i) => { const x = facts(f, i, { win: false, used: 0, gap: 0, elo: 0, now: 1, title: '' }); return { shots: x.shots.map((c, k) => [c.n, c.holed ? 1 : 0, c.bounces, Math.round(lines[i]?.[k] ?? 0), Math.round(c.d0), c.wet ? 1 : 0, c.lip ? 1 : 0, Math.round(c.d1)]), card: x.card.map((q) => [q.shots, q.holed ? 1 : 0]) }; }), tie: m.tie?.order.map((o) => o.d) };
}
if (process.send) process.on('message', (j) => { const A = near(j.l), B = j.h ? near(j.h) : A, t = Date.now(), out = []; while (Date.now() - t < j.ms) { const a = A[Math.floor(Math.random() * 8)], b = B[Math.floor(Math.random() * 8)]; if (a === b) continue; out.push(game(a, b)); } process.send(out); });
else {
  const jobs = LEVELS.flatMap((l) => Array.from({ length: 4 }, () => ({ l, ms: SEC * 1000 * availableParallelism() / 4 }))), GAP = Number(process.env.ECART ?? 0), res = new Map(); if (GAP) jobs.forEach((j) => (j.h = j.l + GAP)); let at = 0;
  await Promise.all(Array.from({ length: availableParallelism() }, () => new Promise((ok) => { const p = fork(import.meta.filename, { execArgv: ['--no-warnings'] }); let j; const next = () => { j = jobs[at++]; j ? p.send(j) : (p.disconnect(), ok()); }; p.on('message', (o) => { res.set(j.l, [...(res.get(j.l) ?? []), ...o]); next(); }); next(); })));
  const avg = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : NaN), pc = (l, d = 0) => (100 * avg(l.map(Number))).toFixed(d) + ' %', n = (v, d = 2) => v.toFixed(d), med = (l) => l.sort((a, b) => a - b)[l.length >> 1];
  if (GAP) for (const l of LEVELS) { const g = res.get(l); console.log(`${l} contre ${l + GAP} : ${pc(g.map((x) => x.w === 1))} pour le mieux classé (${g.length} parties)`); }
  else for (const l of LEVELS) { const g = res.get(l), p = g.flatMap((x) => x.s), sh = p.flatMap((x) => x.shots), card = p.flatMap((x) => x.card), hole = sh.filter((s) => s[1]), band = (a, b) => { const q = sh.filter((s) => s[3] > a && s[3] <= b); return pc(q.map((s) => s[1])); }, t = g.flatMap((x) => x.tie ?? []).filter((d) => d < 5e3);
    console.log(`${l} : ${g.length} parties ; tirs/trou ${n(avg(card.map((c) => c[0])))} ; trou en un ${pc(card.map((c) => c[1] && c[0] === 1))} ; en vue <60 ${band(0, 60)}, 60-120 ${band(60, 120)}, 120-200 ${band(120, 200)}, 200-350 ${band(200, 350)}, >350 ${band(350, 2e3)} ; sans vue ${pc(sh.filter((s) => !s[3]).map((s) => s[1]))} ; rebonds des balles rentrées ${n(avg(hole.map((s) => s[2])), 1)}, ≥3 ${pc(hole.map((s) => s[2] >= 3))}, ≥6 ${pc(hole.map((s) => s[2] >= 6), 1)} ; eau ${pc(sh.map((s) => s[5]))} ; bord ${pc(sh.map((s) => s[6] && !s[1]))} ; départage médian ${n(med(t), 0)}, <10 : ${pc(t.map((d) => d < 10))} (${t.length})`); }
  process.exit();
}
