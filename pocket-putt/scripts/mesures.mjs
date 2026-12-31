/**
 * Mesure le niveau réel des adversaires virtuels avec le moteur du jeu : mêmes tirs, même dispersion, mêmes règles qu'en ligne.
 * Ne règle rien et n'écrit rien : les résultats s'affichent, à reporter dans docs/BOTS.md.
 * Usage : node scripts/mesures.mjs [tirs] [ecart] [loin] [debut]   (tout par défaut) ; EFFORT=0.2 pour un essai rapide, NIVEAUX=1500,1700 pour n'en mesurer que certains.
 */
import { fork } from 'node:child_process'; import { availableParallelism } from 'node:os';
import { COURSES, course } from '../src/shared/courses.ts'; import { compile, simulate, spread, HZ } from '../src/shared/physics.ts'; import { RIVALS } from '../src/shared/rivals.ts';
import { passives, BALL, POWERS, params, statsOf } from '../src/shared/data.ts'; import { think } from '../src/shared/ai.ts'; import { newMatch, pickCourses, playOut, ROUNDS } from '../src/shared/match.ts';
const E = Number(process.env.EFFORT ?? 1), LEVELS = process.env.NIVEAUX?.split(',').map(Number) ?? [900, 1100, 1300, 1500, 1700, 1900, 2150, 2350, 2600, 2900], rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Les cinq adversaires réels les plus proches d'un classement, comme `rival()`. */
const near = (r) => [...RIVALS].sort((a, b) => Math.abs(a.r - r) - Math.abs(b.r - r)).slice(0, 5), P = (q) => params(statsOf(q.up, q.ball, q.blvl), passives(q.ball, q.blvl));
const scatter = (s, p, r) => { const a = (r() + r() - 1) * spread(p, Math.hypot(s.dx, s.dy) / 1000), c = Math.cos(a), n = Math.sin(a); return { ...s, dx: Math.trunc(s.dx * c - s.dy * n), dy: Math.trunc(s.dx * n + s.dy * c) }; };
/** Seul sur un parcours, jusqu'à ce que la balle rentre. */
function hole(id, q, r) {
  const c = course(id), cc = compile(c), p = P(q); let x = c.start[0], y = c.start[1], from = 0, shots = 0;
  while (shots < 30) {
    const g = think({ c, x, y, from, P: p, ...(shots ? {} : { place: { taken: [] } }), cfg: { diff: 1, profile: q.profile, r: q.r, id: q.id }, mods: 0, behind: false }, r); let s = g.next(); while (!s.done) s = g.next();
    if (s.value.at) [x, y] = s.value.at; const o = simulate(cc, x, y, scatter(s.value.shot, p, r), p); shots++; if (o.holed) return shots; x = o.x; y = o.y; from = o.end;
  }
  return shots;
}
/** Une rencontre complète entre deux adversaires, avec les atouts de leur niveau. */
function duel(a, b, first, r) {
  const pw = (q) => { const own = ['impulsion', 'protection', 'huile', 'assistance', 'bouclier', 'rebond', 'repulsion', 'incoulable', 'assassin', 'fantome', 'belier', 'echange'].filter((id) => POWERS[id].lvl <= q.lvl).sort(() => r() - 0.5); return (own.length > 1 ? own : [...own, 'ancrage', 'prisme']).slice(0, 2); };
  const slot = (q, team) => ({ uid: null, name: q.name, avatar: '', ball: q.ball, lvl: q.blvl, team, P: P(q), powers: pw(q), bot: { diff: 1, profile: q.profile, r: q.r, id: q.id } });
  const m = newMatch({ id: 'x', room: '', mode: 'duel', kind: 'friendly', std: false, bo: ROUNDS, mort: true, slots: [slot(a, 0), slot(b, 1)], courses: pickCourses(ROUNDS, null, r) }); m.first = first; const g = playOut(m, r); while (!g.next().done);
  const t = m.tie; return { w: m.winner, one: m.results[0].win, tie: t ? t.order.map((x) => x.d) : null };
}
/** Grands écarts de niveau : ceux que propose la recherche d'adversaires. */
const FAR = [[1000, 1500], [1000, 2000], [1500, 2000], [1500, 2500], [2000, 2500], [2000, 3000], [2500, 3000]];
const JOBS = {
  tirs: () => LEVELS.flatMap((l) => COURSES.map((c, i) => ({ k: 'tirs', l, c: c.id, n: Math.max(1, Math.round(20 * E)), s: i }))),
  ecart: () => LEVELS.flatMap((l) => (l + 200 > 2900 ? [] : Array.from({ length: 20 }, (_, s) => ({ k: 'ecart', l, n: Math.max(1, Math.round(20 * E)), s })))),
  loin: () => FAR.flatMap(([l, h]) => Array.from({ length: 20 }, (_, s) => ({ k: 'loin', l, h, n: Math.max(1, Math.round(20 * E)), s }))),
  debut: () => LEVELS.flatMap((l) => Array.from({ length: 20 }, (_, s) => ({ k: 'debut', l, n: Math.max(1, Math.round(20 * E)), s }))),
};
function work(j) {
  const r = rng(j.l * 7919 + j.s * 104729 + j.k.length * 31), out = [];
  for (let i = 0; i < j.n; i++) {
    if (j.k === 'tirs') out.push(hole(j.c, near(j.l)[i % 5], r));
    else { const n = j.s * j.n + i, first = n % 2, A = near(j.l), a = A[n % 5], B = j.k === 'ecart' ? near(j.l + 200) : j.k === 'loin' ? near(j.h) : A.filter((q) => q !== a), b = B[Math.floor(n / 5) % B.length], d = duel(a, b, first, r); out.push({ ...d, first, d: b.r - a.r }); }
  }
  return out;
}
if (process.send) process.on('message', (j) => process.send(work(j)));
else {
  const kinds = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(JOBS), jobs = kinds.flatMap((k) => JOBS[k]()), res = new Map(), t0 = Date.now(); let at = 0, done = 0;
  await Promise.all(Array.from({ length: availableParallelism() }, () => new Promise((ok, ko) => { const p = fork(import.meta.filename); let j; const next = () => { j = jobs[at++]; if (j) p.send(j); else { p.disconnect(); ok(); } }; p.on('message', (o) => { const k = j.k + j.l + (j.h ?? ''); res.set(k, [...(res.get(k) ?? []), ...o]); if (++done % 40 === 0) console.error(`${done}/${jobs.length}, ${Math.round((Date.now() - t0) / 1000)} s`); next(); }); p.on('exit', (c) => c && ko(new Error('processus arrêté : ' + c))); next(); })));
  const f = (v, d = 0) => v.toFixed(d).replace('.', ','), avg = (l) => l.reduce((a, b) => a + b, 0) / l.length, err = (l) => 1.96 * Math.sqrt(avg(l.map((x) => (x - avg(l)) ** 2)) / l.length), pct = (l) => `${f(100 * avg(l))} % (± ${f(100 * err(l))})`;
  for (const k of kinds) {
    console.log({ tirs: '\nTirs par trou, seul, sur tous les parcours', ecart: '\nVictoires de l’adversaire classé 200 points plus haut', loin: '\nVictoires du mieux classé, grands écarts', debut: '\nÀ niveau égal : avantage de commencer, et départage' }[k]);
    for (const l of k === 'loin' ? FAR.map((f) => f.join('')) : LEVELS) { const o = res.get(k + l); if (!o) continue;
      if (k === 'tirs') console.log(`${l} : ${f(avg(o), 2)} (± ${f(err(o), 2)}) ; trou en un ${f(100 * avg(o.map((x) => +(x === 1))))} % ; ${o.length} trous`);
      else if (k === 'loin') console.log(`${l.slice(0, 4)} contre ${l.slice(4)} : ${pct(o.map((x) => +(x.w === 1)))} ; Elo théorique ${f(100 * avg(o.map((x) => 1 / (1 + 10 ** (-x.d / 400)))))} % ; ${o.length} rencontres`);
      else if (k === 'ecart') console.log(`${l} contre ${l + 200} : ${pct(o.map((x) => +(x.w === 1)))} ; Elo théorique ${f(100 * avg(o.map((x) => 1 / (1 + 10 ** (-x.d / 400)))))} % ; ${o.length} rencontres`);
      else { const won = o.filter((x) => x.one >= 0), t = o.flatMap((x) => x.tie ?? []), d = t.filter((x) => x < 9e3).sort((a, b) => a - b); console.log(`${l} : manche ${pct(won.map((x) => +(x.one === x.first)))}, manches nulles ${f(100 * (1 - won.length / o.length))} % ; rencontre ${pct(o.map((x) => +(x.w === x.first)))} ; départages ${f(100 * avg(o.map((x) => +!!x.tie)))} %, écart moyen ${d.length ? f(avg(d)) : '–'}, médian ${d.length ? f(d[d.length >> 1]) : '–'}, à l’eau ${f((100 * (t.length - d.length)) / (t.length || 1))} % ; ${o.length} rencontres`); } }
  }
  console.log(`\n${Math.round((Date.now() - t0) / 1000)} s`);
}
