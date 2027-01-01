import test from 'node:test';
import assert from 'node:assert/strict';
import { EXTRA, scored, spots, stake, TIE_SHOTS, INTRO, MAX_SHOTS, ROUNDS, newMatch, playOut, pickCourses, READY, Runner, TURN, type Mode, type Slot } from '../src/shared/match.ts';
import { priceOf, CARD_CAP, CARD_PACK, POWERS, POWER_IDS, BALLS, MAX_STAT, params, STANDARD, statCost, statsOf } from '../src/shared/data.ts';
import { BALL_R, compile, simulate, spread } from '../src/shared/physics.ts';
import { RIVALS } from '../src/shared/rivals.ts';
import { COURSES, course, TARGETS } from '../src/shared/courses.ts';
import { teeClamp, teeFree, teeOk, teesOf } from '../src/shared/tee.ts';
import { ratingOf, think, type Memo, type Plan } from '../src/shared/ai.ts';
import { rng } from './partie.ts';
import * as pr from '../src/shared/progress.ts';

/** Tir sans dispersion, pour vérifier les règles au millimètre. */
const EXACT = { ...STANDARD, dev: 0 };
const slot = (team: number, diff: number, uid: string | null = null): Slot => ({ uid, name: 'x', avatar: '', ball: 'atlas', lvl: 1, team, P: EXACT, powers: ['impulsion', 'bouclier'], ...(uid ? {} : { bot: { diff, profile: 4 } }) });
const mk = (mode: Mode, slots: Slot[], bo = 3, mort = true) => newMatch({ mort, id: 'a', room: '', mode, kind: 'friendly', std: true, bo, slots, courses: pickCourses(3, null, Math.random) });
const run = (m: ReturnType<typeof mk>) => { const g = playOut(m, Math.random); while (!g.next().done); return m; };

test('tous les modes, entre bots : jugement collectif, même nombre de tirs pour tous', () => {
  for (const [mode, k] of [['duel', 1], ['duo', 2], ['trio', 3]] as const) for (let n = 0; n < 4; n++) {
    const m = run(mk(mode, Array.from({ length: 2 * k }, (_, i) => slot(Math.floor(i / k), (i * 2 + n) % 5)), ROUNDS)); assert.equal(m.phase, 'done'); assert.ok(m.results.length >= 2);
    for (const r of m.results) {
      const inn = r.order.filter((o) => o.t !== null), min = Math.min(...inn.map((o) => o.shots), MAX_SHOTS); for (const o of r.order) assert.ok(o.t !== null || o.shots >= min || (k > 1 && r.win < 0), 'chacun a eu ses essais, sauf manche arrêtée à égalité');
      const ins = (t: number) => inn.filter((o) => m.slots[o.s].team === t).length; if (r.win < 0) assert.ok(k > 1 ? ins(0) > 0 && ins(1) > 0 : ins(0) === ins(1) && r.teams[0] === r.teams[1], 'manche nulle'); else if (k > 1) if (ins(0) && ins(1)) { const top = (t: number) => Math.min(...inn.filter((o) => m.slots[o.s].team === t).map((o) => o.shots)); assert.ok(top(r.win) < top(1 - r.win), 'rentrées des deux côtés : gagne celle qui l’a fait en moins de coups'); } if (r.win >= 0) assert.ok(ins(r.win) > 0 || ins(1 - r.win) === 0, 'le vainqueur a rentré une balle'); for (const t of [0, 1]) assert.equal(r.teams[t], r.order.filter((o) => m.slots[o.s].team === t).reduce((a, o) => a + o.shots, 0));
    }
  }
});
test('Champion bat Débutant presque toujours, sans tricher', () => { let w = 0; for (let i = 0; i < 24; i++) if (run(mk("duel", [slot(0, 4), slot(1, 0)], ROUNDS)).winner === 0) w++; assert.ok(w >= 20, w + "/24"); });
const human = (m: ReturnType<typeof mk>, first = 0) => { const log: Record<string, any>[] = [], r = new Runner(m, Math.random, (e) => log.push(e)); r.startRound(0, 0); m.first = first; m.turn!.i = r.order()[0]; r.advance(m.t0); for (const b of m.balls) delete b.place; return { r, log, at: (t: number) => m.t0 + (t * 1000) / 120 }; };
test('tirs invalides refusés, chacun son tour, latence bornée', () => {
  const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0, 'v')]); m.courses[0] = 'chenes'; const { r, at } = human(m);
  assert.equal(m.turn!.i, 0); assert.ok(r.shoot(1, 0, -300, 0, [], at(120)), 'pas son tour');
  assert.ok(r.shoot(0, 2000, 0, 0, [], at(120))); assert.ok(r.shoot(0, NaN, 0, 0, [], at(120))); assert.ok(r.shoot(0, 0, 0, 0, [], at(120)));
  assert.equal(r.power(0, 1, 0, at(60)), null); assert.equal(r.shoot(0, 0, -300, 0, [0, 1], at(120)), null);
  assert.equal(m.balls[0].seg!.shot.tick, 120 - 42); assert.equal(m.balls[0].seg!.shot.mods, 17); assert.deepEqual(m.balls[0].uses, [0, 0]); assert.equal(m.turn!.i, 1);
  assert.ok(r.shoot(0, 0, -300, 100, [], at(125)), 'pas de second tir de suite'); assert.ok(r.shoot(1, 0, -300, 130, [], at(130)), 'la balle adverse roule encore');
  assert.equal(r.shoot(1, 0, -300, m.turn!.at, [], at(m.turn!.at)), null); assert.equal(m.turn!.i, 0);
});
test('temps de tour écoulé : le tour passe et compte un tir', () => {
  const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0, 'v')]), { r, log, at } = human(m); const fin = m.turn!.end; assert.ok(fin > TURN, 'du temps en plus pour placer sa balle'); r.advance(at(fin - 1)); assert.equal(m.turn!.i, 0); r.advance(at(fin + 60)); assert.equal(m.turn!.i, 1); assert.equal(m.balls[0].shots, 1); assert.ok(log.some((e) => e.t === 'skip'));
  for (let i = 0; i < 400 && m.winner < 0; i++) r.advance(r.nextWake(m.t0 + i)); let n = m.t0; while (m.phase !== 'done') { n = r.nextWake(n); r.advance(n); } assert.ok(m.winner >= 0, 'deux joueurs absents : le match se termine quand même');
});
/** Équité : le joueur qui ouvre rentre sa balle à son n-ième tir ; tous ceux qui ont joué un tir de moins ont encore droit au leur. */
const fair = (mode: Mode, kind: 'friendly' | 'ranked' | 'tour', first: number, at2: number, reply: 'in' | 'out') => {
  const size = { duel: 2, duo: 4, trio: 6, ffa: 4, solo: 1 }[mode], per = { duel: 1, duo: 2, trio: 3, ffa: 1, solo: 1 }[mode], m = mk(mode, Array.from({ length: size }, (_, i) => slot(Math.floor(i / per), 0, 'u' + i)), ROUNDS); m.kind = kind; if (kind === 'tour') m.tour = 't';
  const { r, at } = human(m, first); m.courses[0] = 'chenes'; const [hx, hy] = r.course.hole, order = r.order(), played: number[] = []; let t = 5;
  const hit = (i: number, good: boolean) => { assert.equal(m.turn!.i, i, `${mode}/${kind} : au tour de ${i}`); delete m.balls[i].place; delete m.balls[i].out; Object.assign(m.balls[i], good ? { x: hx + 30, y: hy } : { x: 60 + 22 * i, y: 520 }); m.balls.forEach((b, k) => { if (k !== i && b.fin === null) Object.assign(b, { x: 60 + 22 * k, y: 520 }); }); assert.equal(r.shoot(i, good ? -120 : 0, good ? 0 : -11, t, [], at(t)), null); assert.equal(m.balls[i].fin !== null, good); played.push(i); t = m.turn!.at; };
  for (let k = 1; k < at2; k++) for (const i of order) hit(i, false);
  hit(order[0], true); assert.equal(m.phase, 'play', 'la manche continue');
  for (const i of order.slice(1)) { assert.equal(m.winner, -1); assert.equal(m.results.length, 0, 'aucun vainqueur avant le dernier tir'); hit(i, reply === 'in'); if (reply === 'in' && per > 1 && m.slots[i].team !== m.slots[order[0]].team) break; }
  assert.equal(m.turn!.i, -1, 'plus personne ne joue'); const cut = reply === 'in' && per > 1; if (cut) assert.equal(played.length, (at2 - 1) * size + 2, 'l’adversaire répond : personne d’autre ne tire'); else assert.ok(m.balls.every((b) => b.shots === at2), 'même nombre de tirs pour tous'); r.advance(at(m.turn!.at + 90)); return { m, r, at, order };
};
for (const [mode, kinds] of [['duel', ['friendly', 'ranked', 'tour']], ['duo', ['friendly', 'ranked', 'tour']], ['trio', ['friendly', 'ranked']]] as const) test(`équité ${mode} : l’adversaire rentre au 2e tir, je joue toujours le mien`, () => {
  for (const kind of kinds) for (const first of [0, 1]) for (const n of [1, 2, 3]) {
    const a = fair(mode, kind, first, n, 'out'), win = a.m.slots[a.order[0]].team; assert.equal(a.m.results[0].win, win, 'j’échoue : il gagne la manche'); assert.equal(a.m.wins[win], 1); assert.equal(a.m.tb, undefined);
    const b = fair(mode, kind, first, n, 'in'); assert.equal(b.m.results[0].win, -1, 'je réussis : égalité'); assert.deepEqual(b.m.wins, b.m.wins.map(() => 0)); assert.equal(b.m.tb, undefined, 'une manche nulle ne mène pas au tie-break'); assert.equal(b.m.winner, -1); b.r.advance(b.m.until); assert.equal(b.m.round, 1); assert.ok(!b.r.course.target, 'nouveau parcours classique'); assert.notEqual(b.m.slots[b.r.order()[0]].team, b.m.slots[b.order[0]].team, 'on alterne qui commence');
  }
});
test('le second joueur rentre alors que le premier a déjà joué autant de tirs : la manche s’arrête', () => {
  const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0, 'v')], 1), { r, at } = human(m); m.courses[0] = 'chenes'; const [hx, hy] = r.course.hole;
  r.shoot(0, 0, -100, 10, [], at(10)); const t = m.turn!.at; Object.assign(m.balls[1], { x: hx + 30, y: hy }); assert.equal(r.shoot(1, -120, 0, t, [], at(t)), null); assert.equal(m.turn!.i, -1); r.advance(at(m.turn!.at + 90)); assert.equal(m.winner, 1); assert.deepEqual(m.results[0].teams, [1, 1]);
});
test('une rencontre commencée avant la mise à jour continue avec la règle équitable', () => {
  const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0, 'v')], ROUNDS), h = human(m); m.courses[0] = 'chenes'; m.v = 3; const r = new Runner(m, Math.random, () => {}), [hx, hy] = r.course.hole; assert.equal(m.v, 4); assert.equal(m.round, 0); Object.assign(m.balls[0], { x: hx + 30, y: hy }); assert.equal(r.shoot(0, -120, 0, 10, [], h.at(10)), null); assert.equal(m.turn!.i, 1, 'son adversaire joue son tir');
});
test('ancien format en trois manches classiques : ramené à trois manches au plus', () => {
  for (let n = 0; n < 5; n++) { const m = run(mk('duel', [slot(0, 3), slot(1, 1)], 3)); assert.equal(m.results.length, 2); assert.ok(m.wins[m.winner] > m.wins[1 - m.winner]); }
});
test('personne ne rentre sa balle : la plus proche du trou gagne la manche', () => {
  const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0, 'v')], ROUNDS), { r, at } = human(m); m.courses[0] = 'chenes'; const [sx, sy] = r.course.start, [, hy] = r.course.hole; let n = 0; Object.assign(m.balls[0], { x: sx - 60, y: sy }); Object.assign(m.balls[1], { x: sx, y: sy + (hy < sy ? -40 : 40) });
  while (m.turn!.i >= 0 && n < 50) { const t = m.turn!.at, i = m.turn!.i; delete m.balls[i].place; assert.equal(r.shoot(i, 10, 0, t, [], at(t)), null); n++; } assert.equal(n, 2 * MAX_SHOTS); r.advance(at(m.turn!.at + 90)); assert.equal(m.results[0].win, 1); assert.deepEqual(m.wins, [0, 1]); assert.equal(m.winner, -1); assert.equal(m.phase, 'between');
});
/** Une rencontre dont chaque manche classique est décidée d'avance : numéro du vainqueur, ou -1 pour une manche nulle. */
const script = (wins: number[], n = 2, tb = 0) => {
  const m = mk(n > 2 ? 'ffa' : 'duel', Array.from({ length: n }, (_, k) => slot(k, 0, 'u' + k)), ROUNDS), r = new Runner(m, Math.random, () => {}), log: string[] = []; m.courses.length = ROUNDS; r.startRound(0, 0); let k = 0;
  while (m.phase !== 'done' && k < 40) {
    r.advance(m.t0); const tie = !!m.tb, w = tie ? tb : wins[k++] ?? 0; log.push(tie ? 'tb' : m.courses[m.round]); assert.equal(tie, !!r.course.target, 'la cible ne sert qu’au tie-break');
    m.balls.forEach((q, i) => { delete q.place; delete q.out; q.prev = [0, 0]; if (tie) { [q.x, q.y] = r.course.target!; q.x += i === w ? 5 : 60 + i; q.shots = 1; } else { q.fin = 50; q.shots = w < 0 || i === w ? 2 : 3; } }); m.turn!.i = -1; m.turn!.at = 60; r.advance(m.t0 + 2000); assert.notEqual(m.phase, 'play'); if (m.phase === 'between') r.advance(m.until);
  }
  return { m, log, score: m.wins.join('-') };
};
test('déroulé d’une rencontre : jamais plus de trois manches, tie-break à égalité', () => {
  const cases: [number[], string, string[]][] = [[[0, 0], '2-0', ['c', 'c']], [[1, 1], '0-2', ['c', 'c']], [[0, -1], '1-0', ['c', 'c']], [[-1, 1], '0-1', ['c', 'c']], [[0, 1], '2-1', ['c', 'c', 'tb']], [[1, 0], '2-1', ['c', 'c', 'tb']], [[-1, -1], '1-0', ['c', 'c', 'tb']]];
  for (const [w, score, kinds] of cases) { const { m, log, score: got } = script(w); assert.equal(got, score, w.join()); assert.deepEqual(log.map((x) => (x === 'tb' ? x : 'c')), kinds, w.join()); const cl = log.filter((x) => x !== 'tb'); assert.equal(new Set(cl).size, cl.length, 'jamais deux fois le même parcours'); assert.equal(m.winner, m.wins.indexOf(Math.max(...m.wins))); assert.deepEqual(m.results.map((x) => x.win), w); }
  assert.equal(script([0, 1], 2, 1).score, '1-2');
  // À quatre : une manche nulle ne donne rien, et seuls les joueurs à une manche partout vont au tie-break.
  assert.equal(script([2, -1], 4).score, '0-0-1-0'); const f = script([3, 1], 4, 1); assert.equal(f.score, '0-2-0-1'); assert.deepEqual(f.m.tb, [1, 3]); const z = script([-1, -1], 4, 2); assert.equal(z.score, '0-0-1-0'); assert.deepEqual(z.m.tb, [0, 1, 2, 3]); assert.equal(z.log.length, 3); assert.equal(z.m.courses.length, 3, 'aucun quatrième terrain');
});
test('entre adversaires virtuels, dans tous les modes : mêmes règles', () => {
  for (const [mode, teams] of [['duel', [0, 1]], ['duel', [0, 1]], ['duel', [0, 1]], ['duo', [0, 0, 1, 1]], ['trio', [0, 0, 0, 1, 1, 1]], ['ffa', [0, 1, 2, 3]]] as [Mode, number[]][]) {
    const m = mk(mode, teams.map((t) => slot(t, 2)), ROUNDS); m.courses.length = ROUNDS; run(m); const cl = m.results.filter((x) => !x.tie), n = m.wins.map((_, k) => cl.filter((x) => x.win === k).length), top = Math.max(...n), tied = n.filter((x) => x === top).length > 1;
    assert.equal(cl.length, 2); assert.equal(m.courses.length, tied ? 3 : 2); assert.equal(!!m.tie, tied, mode); if (tied) assert.equal(m.wins[m.winner], top + 1);
  }
});
test('partie abandonnée par tous : elle s’arrête au lieu de recommencer sans fin', () => {
  const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0, 'v')], ROUNDS); run(m); assert.equal(m.results.length, 2); assert.equal(m.tie, undefined); assert.ok(m.winner >= 0);
});
test('le tir confirme la position choisie, sans autre validation', () => {
  const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0, 'v')], ROUNDS), r = new Runner(m, Math.random, () => {}); r.startRound(0, 0); m.turn!.i = 0; m.courses[0] = 'chenes'; const at = (t: number) => m.t0 + (t * 1000) / 120, [sx, sy] = r.course.start; r.advance(m.t0);
  assert.ok(r.shoot(0, 0, -100, 1, [], at(1), [sx, sy - 90]), 'hors zone'); assert.ok(r.shoot(0, 0, -100, 1, [], at(1), [NaN, 0])); assert.ok(r.shoot(0, 0, 0, 1, [], at(1), [sx, sy]), 'tir nul'); assert.equal(m.balls[0].place, true); assert.equal(m.balls[0].shots, 0);
  assert.equal(r.shoot(0, 0, -100, 1, [], at(1), [sx + 25, sy]), null); assert.deepEqual([m.balls[0].seg!.x, m.balls[0].seg!.y, m.balls[0].place, m.balls[0].shots], [sx + 25, sy, undefined, 1]);
});
test('placement : dans la zone seulement, avant le premier tir, au départage aussi', () => {
  const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0, 'v')], 1), r = new Runner(m, Math.random, () => {}); r.startRound(0, 0); m.first = 0; m.turn!.i = 0; m.courses[0] = 'chenes'; const at = (t: number) => m.t0 + (t * 1000) / 120, [sx, sy] = r.course.start; r.advance(m.t0);
  assert.match(r.shoot(0, 0, -100, 1, [], at(1))!, /Place/); assert.ok(r.place(1, sx, sy, at(2)), 'pas son tour'); assert.ok(r.place(0, sx, sy - 90, at(2)), 'hors zone'); assert.ok(r.place(0, NaN, 0, at(2)));
  assert.equal(r.place(0, sx + 20, sy - 10, at(1000)), null); assert.deepEqual([m.balls[0].x, m.balls[0].y], [sx + 20, sy - 10]); assert.ok(m.turn!.end >= 1000 + 15 * 120); assert.ok(r.place(0, sx, sy, at(1001)), 'une seule fois'); assert.equal(r.shoot(0, 10, 0, 1005, [], at(1005)), null);
  const t = m.turn!.at, b = m.balls[0]; assert.ok(r.place(1, Math.round(b.x), Math.round(b.y), at(t)), 'pas sur une autre balle'); assert.equal(r.place(1, sx - 25, sy, at(t)), null);
  // Toute la surface dessinée est jouable, sur tous les parcours, et assez grande pour offrir de vrais choix.
  for (const c of [...COURSES.map((c) => c.id), ...COURSES.map((c) => c.id + '~m'), ...TARGETS]) { const k = course(c); assert.ok(k.tee && teeOk(k, ...k.start), c + ' départ'); for (const [x, y, w, h] of teesOf(k)) { assert.ok(w * h > (k.size ? 2100 : 3000), `${c} ${w * h}`); for (let i = Math.ceil(x); i <= x + w; i += 2) for (let j = Math.ceil(y); j <= y + h; j += 2) assert.ok(teeFree(k, i, j), `${c} ${i},${j}`); } for (let i = 0; i < 100; i++) { const p = teeClamp(k, k.start[0] + (Math.random() - 0.5) * 300, k.start[1] + (Math.random() - 0.5) * 300); assert.ok(teeOk(k, ...p)); } }
});
/** Deux balles face à face sur L'Étang : la seconde (110 px plus loin que le bord) est poussée vers l'eau ou vers la pelouse. */
const face = (mode: 'duel' | 'duo', mort: boolean, k: number, dx: number, y0 = 290, prep: (m: Match) => void = () => {}) => {
  const m = mk(mode, mode === 'duo' ? [slot(0, 0, 'u'), slot(0, 0, 'w'), slot(1, 0, 'v'), slot(1, 0, 'z')] : [slot(0, 0, 'u'), slot(1, 0, 'v')], 1, mort), { r, at } = human(m); m.courses[0] = 'etang'; let t = 5; for (let n = 0; n < m.slots.length; n++) { assert.equal(r.shoot(m.turn!.i, 0, -30, t, [], at(t)), null); t = m.turn!.at; }
  m.balls.forEach((b, i) => Object.assign(b, { x: 300, y: 60 + 40 * i, out: undefined })); Object.assign(m.balls[0], { x: 50, y: y0 }); Object.assign(m.balls[k], { x: 78, y: 290, prev: [50, 460] }); m.turn = { i: 0, at: t, end: t + TURN }; prep(m);
  assert.equal(r.shoot(0, dx, 0, t, [], at(t)), null); return { m, r, at, b: m.balls[k] };
};
test('balle poussée qui reste sur le terrain : personne n’est éliminé, elle joue de sa nouvelle position', () => {
  for (const mort of [true, false]) {
    const { m, r, at, b } = face('duel', mort, 1, 46); assert.ok(b.x > 80 && b.x < 97, String(b.x)); assert.ok(!b.out && !b.place); assert.equal(b.shots, 1); const x = b.x, y = b.y, t = m.turn!.at; assert.equal(m.turn!.i, 1); assert.equal(r.shoot(1, 0, -100, t, [], at(t)), null); assert.deepEqual([b.seg!.x, b.seg!.y], [x, y]);
  }
});
test('prendre la place d’un adversaire ne l’élimine pas', () => {
  const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0, 'v')], 1), { r, at } = human(m); m.courses[0] = 'pre'; r.shoot(0, 0, -30, 5, [], at(5)); let t = m.turn!.at; r.shoot(1, 0, -30, t, [], at(t)); t = m.turn!.at; Object.assign(m.balls[0], { x: 180, y: 400 }); Object.assign(m.balls[1], { x: 180, y: 350 });
  assert.equal(r.shoot(0, 0, -220, t, [], at(t)), null); assert.ok(Math.abs(m.balls[0].y - 350) < 21, 'la place est prise'); assert.ok(m.balls[1].y < 320); assert.ok(!m.balls[1].out && !m.balls[1].place);
});
test('mode Mort : poussée dans l’eau, une balle revient à sa place et garde ses tirs ; elle ne repart du départ que si un adversaire a pris cette place', () => {
  let home = 0, dead = 0, mates = 0;
  for (const k of [1, 2]) for (let y = 277; y <= 303; y += 2) for (const dx of [140, 200, 260, 420, 700]) {
    const { m, r, b } = face('duo', true, k, dx, y), s = m.balls[0], res = s.seg!, w = simulate(compile(r.course), res.x, res.y, res.shot, m.slots[0].P, { t: 0, others: res.o!.map(([q, X, Y]) => ({ k: q, x: X, y: Y, P: m.slots[q].P, t: m.slots[q].team })) }).others.find((q) => q.k === k)!;
    assert.equal(b.shots, 1, 'tirs conservés'); if (!w.water) continue; const taken = Math.hypot(s.x - 78, s.y - 290) < 2 * BALL_R;
    if (k === 1) { mates++; assert.ok(!b.place, 'un équipier n’élimine jamais'); } else if (taken) { dead++; assert.ok(b.out && b.place); assert.ok(teeOk(r.course, b.x, b.y)); } else { home++; assert.ok(!b.out && !b.place); assert.deepEqual([b.x, b.y], [78, 290]); }
  }
  console.log('poussées à l’eau : revenues', home, 'place prise', dead, 'équipier', mates); assert.ok(home > 3 && dead > 3 && mates > 3, [home, dead, mates].join());
});
test('Bouclier : celui qui te pousse à l’eau et prend ta place est éliminé, toi tu restes ; il s’éteint à ton prochain tour', () => {
  let n = 0, spared = 0; const near = (m: Match) => Math.hypot(m.balls[0].x - 78, m.balls[0].y - 290) < 2 * BALL_R;
  for (let y = 277; y <= 303; y += 2) for (const dx of [140, 200, 260, 420, 700]) {
    const plain = face('duel', true, 1, dx, y); if (!plain.b.place) { const z = face('duel', true, 1, dx, y, (m) => { m.balls[1].fx = { gar: 1 }; }); assert.deepEqual([z.b.x, z.b.y, z.m.balls[0].x, z.m.balls[0].y, !!z.m.balls[0].place], [plain.b.x, plain.b.y, plain.m.balls[0].x, plain.m.balls[0].y, false]); continue; }
    n++; const { m, r, at, b } = face('duel', true, 1, dx, y, (m) => { m.balls[1].fx = { gar: 1 }; }), a = m.balls[0];
    assert.ok(!b.out && !b.place); assert.deepEqual([b.x, b.y], [78, 290]); assert.ok(a.out && a.place && !near(m)); assert.ok(teeOk(r.course, a.x, a.y)); assert.equal(a.shots, 2, 'ses tirs restent comptés'); assert.equal(b.shots, 1); assert.equal(m.turn!.i, 1); assert.equal(b.fx?.gar, undefined, 'éteint dès son tour');
    // Sans le Bouclier, le même tir élimine. Puis, éliminé, on rejoue normalement de la zone de départ.
    Object.assign(a, { x: 50, y, out: undefined, place: undefined }); const t = Math.max(m.turn!.at, a.rest, b.rest); m.turn = { i: 0, at: t, end: t + TURN }; assert.equal(r.shoot(0, dx, 0, t, [], at(t)), null); assert.ok(!a.place && b.place); a.place = a.out = true; m.turn = { i: 0, at: a.rest, end: a.rest + TURN }; assert.equal(r.shoot(0, 0, -60, a.rest, [], at(a.rest), [r.course.start[0] + 40, r.course.start[1]]), null); assert.ok(!a.place && !a.out);
    const i = face('duel', true, 1, dx, y, (m) => { m.balls[1].fx = { gar: 1 }; m.balls[0].inv = 1; }); assert.ok(!i.m.balls[0].place && !i.b.place, 'Invincible : aucun des deux'); assert.deepEqual([i.b.x, i.b.y], [50, 460]); spared++;
    const q = face('duo', true, 1, dx, y, (m) => { m.balls[1].fx = { gar: 1 }; }); assert.ok(!q.b.place && !q.m.balls[0].place, 'un équipier n’est jamais éliminé');
    const off = face('duel', false, 1, dx, y, (m) => { m.balls[1].fx = { gar: 1 }; }); assert.ok(!off.b.place && !off.m.balls[0].place, 'mode Mort coupé');
  }
  assert.ok(n > 3 && spared > 3, String(n));
});
test('Bouclier : actif dès l’activation, même si ce tir finit à l’eau, dépensé une fois, oublié à la manche suivante', () => {
  for (const dx of [0, 700]) { const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0, 'v')], 2), { r, at } = human(m); m.courses[0] = 'etang'; const k = m.slots[0].powers.indexOf('bouclier'); assert.equal(r.power(0, k, 5, at(5)), null); assert.equal(r.shoot(0, dx, dx ? 0 : -60, 5, [], at(5)), null); assert.equal(m.balls[0].fx?.gar, 1); assert.equal(m.balls[0].uses[k], 0); let t = m.turn!.at; assert.equal(r.shoot(1, 0, -30, t, [], at(t)), null); assert.ok((m.balls[1].seg!.o?.[0]?.[3] ?? 0) & 64 || m.balls[0].out, 'visible dans le film'); r.startRound(at(t + 9999), 1); assert.equal(m.balls[0].fx, undefined); }
});
test('sans le mode Mort, une balle poussée dans l’eau revient à sa position précédente', () => { const { b } = face('duel', false, 1, 260); assert.ok(!b.place); assert.ok((b.x === 78 && b.y === 290) || (b.out && b.x === 50 && b.y === 460)); assert.equal(b.shots, 1); });
test('les adversaires virtuels choisissent leur place dans la zone', () => {
  const seen = new Set<string>(); for (let n = 0; n < 12; n++) { const m = mk('duel', [slot(0, 4), slot(1, 4)], 1); m.courses[0] = 'chenes'; const log: any[] = [], r = new Runner(m, Math.random, (e) => log.push(e)); r.startRound(0, 0); let now = m.t0; r.advance(now); while (r.work(() => false, now)); const e = log.find((q) => q.t === 'placed'); assert.ok(e && teeOk(r.course, e.x, e.y)); assert.ok(log.indexOf(e) < log.findIndex((q) => q.t === 'aim')); seen.add(e.x + ',' + e.y); for (let k = 0; k < 50 && !m.balls[e.s].shots; k++) { now = r.nextWake(now); r.advance(now); } assert.equal(m.balls[e.s].shots, 1); } assert.ok(seen.size > 3);
});
test('l’ancrage pendant un choc recalcule toutes les balles', () => {
  const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0, 'v')], 1); m.slots[0].powers = ['ancrage']; const { r, at } = human(m); m.courses[0] = 'chenes';
  r.shoot(0, 0, -30, 5, [], at(5)); let t = m.turn!.at; r.shoot(1, 0, -30, t, [], at(t)); t = m.turn!.at; Object.assign(m.balls[0], { x: 60, y: 500 }); Object.assign(m.balls[1], { x: 200, y: 500 });
  r.shoot(0, 400, 0, t, [], at(t)); assert.ok(m.balls[1].x !== 200 || m.balls[1].out); assert.equal(r.power(0, 0, t + 20, at(t + 20)), null); assert.equal(m.balls[1].x, 200); assert.equal(m.balls[1].out, undefined); assert.ok(m.balls[0].x < 186); assert.equal(m.turn!.i, 1);
});
test('tie-break au plus près du centre, avec les distances', () => {
  const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0, 'v')], ROUNDS); const { r, at } = human(m); for (const w of [0, 1]) { if (w) r.advance(m.until); r.advance(m.t0); m.balls.forEach((q, i) => { delete q.place; delete q.out; q.fin = 50; q.shots = i === w ? 1 : 2; }); m.turn!.i = -1; m.turn!.at = 60; r.advance(at(200)); }
  let t = 0; assert.deepEqual(m.wins, [1, 1]); assert.deepEqual(m.tb, [0, 1]); assert.equal(m.winner, -1); m.courses[2] = 'cible4'; r.advance(m.until); assert.ok(r.course.target); assert.ok(m.balls.every((b) => b.place)); r.advance(m.t0); for (const b of m.balls) delete b.place; const a = m.turn!.i, b = 1 - a, cx = r.course.target![0];
  assert.equal(r.shoot(a, 0, -40, 0, [], at(0)), null); t = m.turn!.at; assert.equal(m.turn!.i, b); assert.equal(r.shoot(b, cx - 180, -420, t, [], at(t)), null); assert.deepEqual(m.balls[b].seg!.o, undefined); assert.equal(m.turn!.i, -1); r.advance(at(m.turn!.at + 90));
  assert.equal(m.winner, b); assert.ok(m.tie!.order[0].d! < m.tie!.order[1].d!); assert.equal(m.wins[b], 2); assert.equal(m.results.length, 2);
});
/** Met un duel à 1-1 et ouvre le tie-break sur la cible voulue ; fait jouer chacun, puis rend le verdict. `who` : qui tire vraiment. */
const toTie = (mode: Mode, slots: Slot[], target: string) => { const m = mk(mode, slots, ROUNDS); m.results = [{ course: '', order: slots.map((_, s) => ({ s, t: null, pts: 0, shots: 1, pen: 0 })), teams: [1, 1], win: 0 }]; m.round = 1; m.courses = [m.courses[0], m.courses[1], target]; const log: Record<string, any>[] = [], r = new Runner(m, Math.random, (e) => log.push(e)); r.startRound(0, 2); m.wins = [1, 1]; m.tb = [0, 1]; r.advance(m.t0); return { m, r, log, at: (t: number) => m.t0 + (t * 1000) / 120 }; };
test('tie-break : la partie Devdas – Pim du 29 décembre, rejouée', () => {
  const { m, r, at } = toTie('duel', [slot(0, 0, 'u'), slot(1, 0, 'v')], 'cible3'); m.slots[0].P = { ...EXACT, vmax: 880 }; m.slots[1].P = { ...EXACT, vmax: 904, bounce: 0.044, resist: 0.856 }; m.first = 0; m.turn!.i = 0;
  assert.equal(r.shoot(0, -213, -406, 10, [], at(10), [285, 493]), null); let t = m.turn!.at; assert.equal(r.shoot(1, -149, -486, t, [], at(t), [228, 498]), null); assert.equal(m.winner, -1, 'pas de verdict tant que la balle roule'); r.advance(at(m.balls[1].rest - 1)); assert.equal(m.winner, -1); r.advance(at(m.turn!.at + 200));
// La physique a changé depuis (2.1) : les positions aussi, mais le verdict doit toujours suivre les distances réellement mesurées.
  const [cx, cy] = course('cible3').target!, d = m.balls.map((b) => Math.hypot(b.x - cx, b.y - cy)); assert.ok(d[0] < 9000 && d[1] < 9000 && d[0] !== d[1]); m.tie!.teams.forEach((x, i) => assert.ok(Math.abs(x - d[i]) < 1e-9)); assert.equal(m.winner, d[0] < d[1] ? 0 : 1);
});
test('tie-break : le plus proche gagne toujours, quel que soit l’ordre, la cible ou le mode', () => {
  let n = 0, wet = 0, long = 0; for (let k = 0; k < 600; k++) for (const [mode, size] of [['duel', 1], ['duo', 2], ['trio', 3]] as const) {
    const id = TARGETS[k % TARGETS.length], { m, r, log, at } = toTie(mode, Array.from({ length: 2 * size }, (_, i) => slot(Math.floor(i / size), 0, 'u' + i)), id), [cx, cy] = course(id).target!;
    let shots = 0; for (; m.turn!.i >= 0; shots++) { const open = !m.balls.some((b) => scored(r.course, b)), i = m.turn!.i, b0 = m.balls[i], first = !!b0.place, t = Math.max(0, m.turn!.at), tee = teesOf(r.course)[0]; assert.ok(open || b0.shots < Math.max(...m.balls.map((b) => b.shots)), 'cible touchée : on ne finit que le tour'); assert.equal(m.winner, -1, 'on attend tous les tirs'); const far = Math.hypot(cx - b0.x, cy - b0.y), push = first ? 0 : Math.min(700, 150 + far); assert.equal(r.shoot(i, Math.round((push * (cx - b0.x)) / (far || 1) + Math.random() * 300 - 150), first ? -Math.round(330 + Math.random() * 420) : Math.round((push * (cy - b0.y)) / (far || 1)), t, [], at(t), [Math.round(tee[0] + tee[2] / 2 + Math.random() * 40 - 20), Math.round(tee[1] + tee[3] / 2)]), null); r.advance(at(m.balls[i].rest - 1)); assert.equal(m.winner, -1, 'on attend l’arrêt'); }
    assert.ok(new Set(m.balls.map((b) => b.shots)).size === 1, 'même nombre de tirs'); assert.ok(m.balls[0].shots === TIE_SHOTS || m.balls.some((b) => scored(r.course, b)), 'fini parce que la cible est touchée, ou au dernier tir'); if (m.balls[0].shots > 1) long++;
    r.advance(at(m.turn!.at + 200)); for (const b of m.balls) if (b.wet !== undefined) assert.ok(b.wet < 900, 'point de chute connu'); const d = m.balls.map((b) => (b.wet !== undefined ? 9000 + b.wet! : Math.hypot(b.x - cx, b.y - cy))); wet += d.filter((x) => x >= 9000).length;
    for (const o of m.tie!.order) assert.ok(Math.abs(o.d! - d[o.s]) < 1e-9, 'distance rangée au bon joueur');
    if (size === 1 && d[0] !== d[1]) { n++; assert.equal(m.winner, d[0] < d[1] ? 0 : 1); assert.equal(m.tie!.win, m.winner); const e = log.find((q) => q.t === 'round')!; assert.equal(e.winner, m.winner); assert.ok(!log.some((q) => q.t === 'done'), 'rien n’est attribué avant l’affichage des distances'); r.advance(m.until - 1); assert.equal(m.phase, 'between'); r.advance(m.until); assert.equal(m.phase, 'done'); }
    assert.ok(m.winner >= 0, 'toujours un gagnant'); assert.equal(m.courses.length, 3); if (size > 1) assert.ok(m.tie!.teams[m.winner] <= m.tie!.teams[1 - m.winner]);
  } assert.ok(n > 500, String(n)); assert.ok(wet > 5, String(wet)); assert.ok(long > 200, String(long));
});
test('tie-break : égalité parfaite réglée sans quatrième terrain, tir non joué ou à l’eau jamais devant', () => {
  const end = (f: (m: ReturnType<typeof mk>, c: [number, number]) => void) => { const { m, r, at } = toTie('duel', [slot(0, 0, 'u'), slot(1, 0, 'v')], 'cible5'); m.balls.forEach((b) => { delete b.place; delete b.out; b.prev = [180, 500]; b.shots = 1; }); f(m, course('cible5').target as [number, number]); m.turn!.i = -1; m.turn!.at = 60; r.advance(at(300)); return { m, r }; };
  // Même distance au millimètre près : les manches déjà jouées décident (joueur 1 : moins de tirs), toujours de la même façon.
  for (const [a, b, w] of [[3, 2, 1], [2, 3, 0]]) for (let k = 0; k < 10; k++) { const { m } = end((m, [x, y]) => { m.results[0].order.forEach((o) => { o.shots = o.s ? b : a; }); Object.assign(m.balls[0], { x: x + 9, y }); Object.assign(m.balls[1], { x: x - 9, y }); }); assert.equal(m.winner, w); assert.equal(m.phase, 'between'); }
  assert.equal(end((m, [x, y]) => { Object.assign(m.balls[0], { x, y, prev: null }); Object.assign(m.balls[1], { x: 40, y: 560 }); }).m.winner, 1, 'balle posée sans tirer'); assert.equal(end((m, [x, y]) => { Object.assign(m.balls[0], { x, y, pen: 1, wet: 400 }); Object.assign(m.balls[1], { x: 40, y: 560 }); }).m.winner, 1, 'à l’eau'); assert.equal(end((m) => { m.balls.forEach((b, i) => Object.assign(b, { pen: 1, wet: 90 - i * 50 })); }).m.winner, 1, 'toutes les deux à l’eau : celle tombée le plus près');
});
test('présentation : la partie démarre plus tôt quand tout le monde est prêt', () => {
  const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0)]), r = new Runner(m, Math.random, () => {}); r.startRound(0, 0); assert.equal(m.t0, INTRO); r.go('u', 2000); assert.equal(m.t0, 2000 + READY); r.go('u', 2500); assert.equal(m.t0, 2000 + READY);
});
test('une partie de l’ancienne formule reprend au tour par tour', () => {
  const m = mk('duel', [slot(0, 2), slot(1, 2)], 1); delete m.v; m.phase = 'play'; m.t0 = 1; m.wins = [1, 0]; m.results = [{} as never]; m.balls = [{ fin: null, uses: [] } as never, { fin: null, uses: [] } as never];
  const r = new Runner(m, Math.random, () => {}); let now = 100; while (m.phase !== 'done') { while (r.work(() => false, now)); now = r.nextWake(now); r.advance(now); } assert.equal(m.v, 4); assert.ok(m.results.length >= 1); assert.ok(m.winner >= 0);
});
test('un joueur déconnecté est relayé par un bot puis reprend la main', () => {
  const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0)]); const r = new Runner(m, Math.random, () => {}); r.startRound(0, 0); r.advance(m.t0);
  r.presence('u', false, 4000); r.advance(18000); assert.ok(!m.slots[0].relay); r.advance(19001); assert.ok(m.slots[0].relay); r.presence('u', true, 20000); assert.ok(!m.slots[0].relay);
});
test('économie : 89 balles, montée de niveau', () => {
  assert.equal(BALLS.length, 90); assert.equal(new Set(BALLS.map((b) => b.id)).size, 90); assert.deepEqual(BALLS.filter((b) => b.solo).map((b) => b.id), ['reine']); assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map((r) => BALLS.filter((b) => b.rar === r).length), [6, 11, 13, 22, 19, 18, 1]); assert.ok(BALLS.every((b) => b.solo || (b.st.pre ?? 0) < BALLS.find((x) => x.solo)!.st.pre!), 'la meilleure précision du catalogue');
  const p = pr.freshProfile(), g = pr.noGains(); pr.grant(p, g, { xp: 5000 }); assert.ok(g.levels.length > 10); assert.equal(pr.levelOf(1e9).lvl, 100);
  assert.deepEqual(statsOf(p.up, p.ball, 1), { pow: 63, pre: 33 }); assert.equal(pr.upgradeStat(p, 'pow'), null); assert.deepEqual(statsOf(p.up, p.ball, 1), { pow: 66, pre: 33 }); p.coins = 0; assert.ok(pr.upgradeStat(p, 'pow'));
  assert.equal(pr.hydrate({ coins: 7 }).coins, 7);
});
test('Force plafonnée à 130, Précision à 110, pour toutes les balles, joueurs et adversaires', () => {
  const max = { pow: MAX_STAT, pre: MAX_STAT }; let P = 0, Q = 0; for (const b of BALLS) for (let l = 1; l <= 5; l++) { const v = statsOf(max, b.id, l); assert.ok(v.pow <= 130 && v.pre <= 110, b.id); P = Math.max(P, v.pow); Q = Math.max(Q, v.pre); } assert.deepEqual([P, Q], [130, 110]); for (const q of RIVALS) { const v = statsOf(q.up, q.ball, q.blvl); assert.ok(v.pow <= 130 && v.pre <= 110); }
  assert.deepEqual(params({ pow: 500, pre: 500 }), params({ pow: 130, pre: 110 }));
});
test('coffres : pièces, deux cartes, souvent une balle, garanties tenues', () => {
  const N = 6000, freq = pr.CHESTS.map((c, type) => {
    const p = pr.freshProfile(), n = [0, 0, 0, 0, 0, 0]; let dry = 0, dry2 = 0, none = 0, balls = 0, titles = 0;
    for (let i = 0; i < N; i++) {
      p.chests = [type]; const had = { ...p.balls }, c0 = p.coins, s0 = p.shards, g0 = p.gems, t0 = p.titles.length, l = pr.openChest(p, 0, Math.random)!; if (!i) assert.ok(l.ball, 'le tout premier coffre donne une balle');
      assert.equal(l.cards.length, pr.CARDS); assert.notEqual(l.cards[0].id, l.cards[1].id); assert.ok(POWERS[l.cards[0].id].rar <= POWERS[l.cards[1].id].rar); assert.equal(p.shards - s0, l.shards + l.cards.reduce((a, k) => a + k.shards, 0)); assert.equal(p.coins - c0, l.coins); assert.ok(l.coins > 0); assert.equal(p.gems - g0, l.gems); assert.equal(p.titles.length - t0, l.title ? 1 : 0); if (l.title) titles++;
      if (l.ball) { const b = BALLS.find((x) => x.id === l.ball)!; assert.equal(b.rar, l.rar); assert.ok(p.balls[l.ball]); assert.equal(l.isNew, !had[l.ball]); assert.equal(l.shards > 0, !l.isNew); n[l.rar]++; balls++; none = 0; } else { none++; assert.deepEqual(p.balls, had); assert.equal(l.shards, 0); }
      assert.ok(none <= pr.NO_BALL); dry = l.ball && l.rar >= 2 ? 0 : dry + 1; dry2 = l.ball && l.rar >= 3 ? 0 : dry2 + 1; assert.ok(dry < pr.PITY[0] && dry2 < pr.PITY[1]); assert.equal(l.left, pr.PITY[0] - dry);
    }
    assert.equal(pr.openChest(p, 0, Math.random), null); assert.ok(balls / N >= c.ball - 0.02, `${c.name} : ${balls / N}`); assert.ok(Object.keys(p.balls).length >= (type === 5 ? 32 : type > 2 ? 42 : 38), 'la collection se complète ' + Object.keys(p.balls).length); console.log(c.name, 'balle', (100 * balls / N).toFixed(0) + ' %, titres trouvés', titles); return n.map((x) => (100 * x) / balls);
  });
  console.log('raretés par coffre :', freq.map((f) => f.map((x) => x.toFixed(1)).join('/')).join(' ')); assert.ok(freq[0].slice(0, 4).every((x) => x > 0) && freq[5][4] > freq[1][4] && freq[4][3] > freq[1][3]);
  const p = pr.freshProfile(); const prix = priceOf('comete'); p.gems = prix - 1; assert.ok(pr.buy(p, 'ball', 'comete')); p.gems = prix; assert.equal(pr.buy(p, 'ball', 'comete'), null); assert.equal(p.gems, 0); assert.ok(p.balls.comete); assert.ok(pr.buy(p, 'ball', 'comete')); assert.ok(pr.buy(p, 'ball', 'atlas')); p.shards = 10; p.coins = 180; assert.equal(pr.upgradeBall(p, 'comete'), null); assert.deepEqual([p.shards, p.coins, p.balls.comete.lvl], [0, 0, 2]);
});
test('titres : très rares, et plus rares encore dans les beaux coffres', () => {
  const avg = pr.CHESTS.map((_, type) => { let q = 0, n = 0; for (let i = 0; i < 9000; i++) { const p = pr.freshProfile(); p.chests = [type]; const t = pr.openChest(p, 0, Math.random)!.title; if (t) { n++; q += t.rar; } } assert.ok(Math.abs((100 * n) / 9000 - pr.TITLE_DROP[type]) < 2.2); return q / n; });
  assert.ok(avg[5] > avg[3] && avg[3] > avg[0] && avg[5] > 2.4 && avg[0] < 1, avg.join()); const all = pr.allTitles(); assert.equal(new Set(all).size, all.length); assert.ok(all.every((t) => t.length <= 22));
});
test('prestige : record et exploits, jamais redescendu', () => {
  const p = pr.freshProfile(); assert.equal(pr.checkPrestige(p, 2500), 0, 'le classement seul ne suffit pas'); p.tot.wins = 10; assert.equal(pr.checkPrestige(p, 1199), 0); assert.equal(pr.checkPrestige(p, 2500), 1); assert.equal(pr.checkPrestige(p, 1000), 0); assert.equal(p.pres, 1); Object.assign(p.tot, { wins: 250, best: 10, hio: 25, tourWins: 10 }); assert.equal(pr.checkPrestige(p, 1650), 3); assert.equal(pr.checkPrestige(p, 2300), 6); assert.equal(pr.checkPrestige(p, 3200), 8); assert.equal(pr.checkPrestige(p, 12000), 9, 'neuf exploits, neuf cadres'); Object.assign(p.tot, { wins: 1000, best: 15, hio: 50, tourWins: 25 }); assert.equal(pr.checkPrestige(p, 9999), 12); assert.equal(pr.checkPrestige(p, 10000), 13); assert.equal(pr.checkPrestige(p, 20000), 14, 'quatorze exploits, quatorze cadres'); Object.assign(p.tot, { wins: 2500, best: 25, hio: 300, tourWins: 100 }); assert.equal(pr.checkPrestige(p, 19999), 19); assert.equal(pr.checkPrestige(p, 30000), 20); assert.equal(pr.checkPrestige(p, 1000), 0); assert.equal(p.pres, 20); assert.equal(pr.hydrate({ v: 4 } as never).pres, 0); assert.ok(pr.PRESTIGE.every((x) => x.feats <= pr.FEATS.length));
});
test('six coffres : tables complètes, de plus en plus généreuses, tirage conforme, anciens coffres conservés', () => {
  const val = [1, 3, 8, 20, 50, 120], worth = pr.CHESTS.map((c) => c.w.reduce((a, x, i) => a + x * val[i], 0)); assert.equal(pr.CHESTS.length, 6); for (const c of pr.CHESTS) { assert.ok(Math.abs(c.w.reduce((a, b) => a + b, 0) - 100) < 1e-9, c.name); assert.ok(c.w[5] > 0 && c.w[4] > 0, 'même modeste, il peut surprendre'); } for (let i = 1; i < 6; i++) assert.ok(worth[i] > worth[i - 1] && pr.CHESTS[i].coins[0] > pr.CHESTS[i - 1].coins[0]);
  assert.equal(pr.CHEST_DROP.reduce((a, b) => a + b, 0), 100); const n = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < 40000; i++) n[pr.dropChest(Math.random)]++; n.forEach((x, i) => assert.ok(Math.abs(x / 400 - pr.CHEST_DROP[i]) < 1.2)); 
  const p = pr.hydrate({ v: 2, chests: [0, 2, 1] } as never); assert.deepEqual(p.chests, [0, 4, 1], 'un coffre royal reste royal'); assert.deepEqual(pr.hydrate(JSON.parse(JSON.stringify(p))).chests, [0, 4, 1]); assert.deepEqual(pr.hydrate({ v: 3, chests: [2] } as never).chests, [4]);
});
test('chances des coffres : le bois suit la table demandée, et chaque tirage la respecte', () => {
  assert.deepEqual([...pr.CHESTS[0].w], [62, 27, 8.6, 2, 0.35, 0.05]); for (let i = 1; i < 6; i++) assert.ok(pr.CHESTS[i].w[5] > pr.CHESTS[i - 1].w[5] && pr.CHESTS[i].w[5] <= 1.2, 'une ancestrale reste exceptionnelle');
  const n = [0, 0, 0, 0, 0, 0], N = 200000; for (let i = 0; i < N; i++) { const p = { ...pr.freshProfile(), pity: [0, 0] as [number, number], titles: pr.allTitles() }; p.chests = [0]; n[pr.openChest(p, 0, Math.random)!.rar]++; }
  n.forEach((x, i) => { const w = pr.CHESTS[0].w[i] / 100, e = 5 * Math.sqrt((w * (1 - w)) / N) + 1e-9; assert.ok(Math.abs(x / N - w) < e, `${i} : ${x / N}`); });
});
test('titres : gagnés par niveau, y compris pour les anciens, et dans les coffres, jamais en double', () => {
  const all = pr.allTitles(); assert.ok(all.length >= 50); assert.equal(new Set(all).size, all.length); assert.ok(all.every((t) => t.length <= 20));
  const xp = (l: number) => { let x = 0; for (let i = 1; i < l; i++) x += pr.xpNeed(i); return x; }, old = pr.hydrate({ v: 4, xp: xp(26), titles: ['Apprenti', 'Joueur du dimanche'], title: 'Joueur du dimanche', victories: ['confettis', 'xneige'] } as never);
  for (const t of ['Puceau', 'Canard', 'Le Jnoune', 'Bonhomme de neige']) assert.ok(old.titles.includes(t), t); assert.ok(!old.titles.includes('Le Dominant')); assert.equal(old.title, 'Joueur du dimanche'); assert.equal(old.titles.filter((t) => t === 'Joueur du dimanche').length, 1); assert.deepEqual(pr.hydrate(JSON.parse(JSON.stringify(old))), old);
  const neuf = pr.hydrate({ ...pr.freshProfile(), xp: xp(26) } as never); assert.deepEqual(neuf.titles, ['Apprenti', 'Habitué du green', 'Le Jnoune'], 'depuis la 5.5, seuls les paliers en donnent'); assert.deepEqual(old.fresh, ['Bonhomme de neige']);
  const p = pr.freshProfile(); let k = 0; for (let i = 0; i < 4000; i++) { p.chests = [i % 6]; const l = pr.openChest(p, 0, Math.random)!; if (l.title) { k++; assert.equal(l.title.rar, pr.titleRar(l.title.t)); } } assert.equal(k, pr.CHEST_TITLES.flat().length, 'tous trouvables'); assert.equal(new Set(p.titles).size, p.titles.length);
});
test('traînées : tout ce qui a été dépensé est rendu, une seule fois', () => {
  const raw = { v: 2, coins: 10, gems: 5, trail: 'bonbon', trails: ['aucune', 'craie', 'bonbon', 'aurore', 'xsucre'], ball: 'cerise', balls: { atlas: { lvl: 1 }, cerise: { lvl: 2 } } } as never, p = pr.hydrate(raw), again = pr.hydrate(JSON.parse(JSON.stringify(p)));
  assert.deepEqual([p.coins, p.gems, p.ball, p.balls.cerise.lvl], [10 + 300 + 1500, 5 + 70 + 10, 'cerise', 2]); assert.ok(!('trail' in p) && !('trails' in p)); assert.deepEqual(again, p); assert.ok(pr.buy(p, 'trail', 'craie'), 'plus rien à acheter');
});
test('adversaires : collections variées, de plus en plus prestigieuses', () => {
  const rar = new Map(BALLS.map((b) => [b.id, b.rar])), t = RIVALS.length / 4, avg = (i: number) => RIVALS.slice(i * t, (i + 1) * t).reduce((a, q) => a + rar.get(q.ball)!, 0) / t; assert.ok(avg(0) < avg(1) && avg(1) < avg(2) && avg(2) < avg(3)); assert.equal(new Set(RIVALS.flatMap((q) => [q.ball, ...q.balls])).size, BALLS.filter((b) => !b.solo).length, 'toutes les balles sont représentées');
  for (const q of RIVALS) { assert.ok(q.balls.length && !q.balls.includes(q.ball)); for (const b of q.balls) assert.ok(rar.get(b)! <= rar.get(q.ball)!, q.id); }
});
test('anciennes cartes converties en éclats, balles et niveaux conservés', () => {
  const raw = { v: 1, coins: 100, ball: 'reglisse', balls: { atlas: { lvl: 1, cards: 0 }, reglisse: { lvl: 3, cards: 7 }, comete: { lvl: 2, cards: 4 }, galet: { lvl: 2, cards: 9 }, eclipse: { lvl: 1, cards: 1 }, xneige: { lvl: 1, cards: 0 } } } as never, p = pr.hydrate(raw);
  assert.equal(p.ball, 'comete'); assert.equal(p.balls.comete.lvl, 3); assert.equal(p.balls.coquille.lvl, 2); assert.equal(p.balls.eclipse.lvl, 1); assert.ok(p.balls.xneige); for (const o of Object.values(p.balls)) assert.ok(!o.cards);
  assert.equal(p.shards, 7 * 2 + 4 * 5 + 9 + 40 + 12 + 15, 'cartes, plus la balle en double et son niveau'); assert.equal(p.coins, 100 + 180); assert.deepEqual(pr.hydrate(JSON.parse(JSON.stringify(p))), p, 'converti une seule fois');
});
test('classement unique : 30, 60 et 80 points à égalité, jusqu’à 120 pour un exploit, pertes en miroir', () => {
  const win = (k: string, d: number) => pr.eloDelta(k, 1000, 1000 + d, true), lose = (k: string, d: number) => pr.eloDelta(k, 1000, 1000 + d, false);
  assert.deepEqual(['duel', 'duo', 'trio'].map((k) => win(k, 0)), [30, 60, 80]); assert.equal(pr.freshRow().rating, 1000);
  for (const k of ['duel', 'duo', 'trio']) {
    let last = 0; for (let d = -1500; d <= 1500; d += 10) { const w = win(k, d); assert.ok(w >= last && w <= 120, `${k} ${d} : ${w}`); last = w; assert.equal(w + pr.eloDelta(k, 1000 + d, 1000, false), 0, 'ce que l’un gagne, l’autre le perd'); }
    assert.ok(win(k, 450) >= 75 && win(k, 450) <= 105 && win(k, 1000) > 115); assert.ok(win(k, -400) <= 12 && win(k, -400) >= 0); assert.ok(lose(k, 400) >= -12, 'perdre contre bien plus fort coûte peu'); assert.ok(lose(k, -400) <= -75, 'perdre contre bien plus faible coûte cher');
    // Personne ne gagne de points en moyenne : gains × chances = pertes × risques.
    for (const d of [0, 100, 300, 700]) { const e = pr.expected(1000, 1000 + d); assert.ok(Math.abs(e * pr.stake(k, e) - (1 - e) * pr.stake(k, 1 - e)) < 1e-9); }
  }
  assert.equal(pr.damping(0, true), 1); assert.ok(pr.damping(1, true) < 0.7 && pr.damping(2, false) === 1 && pr.damping(3, false) < 0.7 && pr.damping(30, true) === 0.05);
  const r = pr.freshRow(); pr.applyRow(r, 49, true); pr.applyRow(r, -32, false); assert.deepEqual([r.rating, r.peak, r.w, r.l], [1017, 1049, 1, 1], 'le record reste');
  assert.equal(pr.teamElo([1000, 3000]), 2000); assert.ok(pr.upset(1000, 1400) && !pr.upset(1000, 1200));
  // Au-delà de 3 000, une victoire rapporte encore et une défaite ne ruine pas : 10 000 reste accessible
  assert.equal(pr.eloDelta('duel', 9000, 3000, true), 30); assert.equal(pr.eloDelta('duel', 9000, 3000, false), -30); assert.equal(pr.eloDelta('duel', 9000, 4000, true), 30); assert.equal(pr.teamElo([9000, 1000]), 2000); assert.equal(pr.eloDelta('duel', 1500, 9000, true), pr.eloDelta('duel', 1500, 3000, true)); assert.ok(pr.eloDelta('duel', 9000, 1500, true) <= 1);
});
test('tournoi : le prix final grandit avec le prestige, balle rare ou mieux', () => {
  assert.deepEqual([[8, 1400], [8, 1700], [16, 1700], [16, 1900]].map(([n, r]) => pr.tourTier(n, r)), [0, 1, 2, 3]); const T = pr.TOUR_PRIZE; for (let i = 1; i < T.length; i++) assert.ok(T[i].coins > T[i - 1].coins && T[i].gems > T[i - 1].gems && T[i].chest >= T[i - 1].chest && T[i].w[4] + T[i].w[5] > T[i - 1].w[4] + T[i - 1].w[5]);
  for (const t of T) { assert.ok(Math.abs(t.w.reduce((a, b) => a + b) - 100) < 1e-9 && t.chest >= 3); const p = pr.freshProfile(), n = Object.keys(p.balls).length, b = pr.prizeBall(p, t.w, Math.random); assert.ok(b.rar >= 1 && b.isNew && Object.keys(p.balls).length === n + 1); }
});
test('emblèmes : un palier par seuil, sans nom', () => {
  assert.deepEqual([999, 1000, 1199, 1200, 1400, 1600, 1800, 2000, 2299, 2300, 2699, 2700, 3200, 4000, 5000, 6500, 8000, 9999, 10000, 11999, 12000, 13500, 15000, 16000, 17500, 19000, 19999, 20000, 50000].map(pr.tierOf), [0, 1, 1, 2, 3, 4, 5, 6, 6, 7, 7, 8, 9, 10, 11, 12, 13, 13, 14, 14, 15, 16, 17, 18, 19, 20, 20, 21, 21]); assert.deepEqual(pr.rankOf(1300), { i: 2, next: 100, at: 1400, pct: 0.5 }); assert.equal(pr.rankOf(2500).next, 200); assert.equal(pr.rankOf(9900).next, 100); assert.equal(pr.rankOf(10000).next, 2000); assert.equal(pr.rankOf(20000).next, 0); assert.equal(pr.rankOf(26000).i, 21);
});
test('adversaires proches du classement, avec des écarts des deux côtés', () => {
  const N = 20000, l = Array.from({ length: N }, () => pr.spreadElo(Math.random)), part = (f: (x: number) => boolean) => l.filter(f).length / N;
  assert.ok(Math.abs(part((x) => Math.abs(x) <= 100) - 0.6) < 0.02, '60 % équilibrées'); assert.ok(Math.abs(part((x) => x >= 150) - 0.2) < 0.02 && Math.abs(part((x) => x <= -150) - 0.2) < 0.02, '20 % plus fort, 20 % plus faible'); assert.ok(l.some((x) => x > 1000) && l.every((x) => Math.abs(x) <= 1200));
  assert.ok(RIVALS[0].r < 810 && RIVALS.at(-1)!.r > 2390); for (let r = 800; r <= 2400; r += 20) assert.ok(RIVALS.some((q) => Math.abs(q.r - r) <= 20), 'personne vers ' + r);
  const third = RIVALS.length / 3, mean = (f: (q: (typeof RIVALS)[number]) => number, i: number) => RIVALS.slice(i * third, (i + 1) * third).reduce((a, q) => a + f(q), 0) / third; for (const f of [(q: any) => q.up.pow, (q: any) => q.up.pre, (q: any) => q.lvl]) assert.ok(mean(f, 0) < mean(f, 1) && mean(f, 1) < mean(f, 2), 'force, précision et expérience suivent le classement');
});
test('un bot relais joue au niveau du joueur, un ancien match sans classement reste lisible', () => {
  assert.equal(ratingOf({ diff: 4, profile: 0 }), 1700); assert.equal(ratingOf({ diff: 1, profile: 0, r: 1500 }), 1500);
});
test('un match entre bots interrompu sans cesse finit quand même', () => {
  let m = mk('duo', [slot(0, 4), slot(0, 3), slot(1, 3), slot(1, 4)]), clock = { now: 0 }, n = 0;
  while (n++ < 400) { const g = playOut(m, Math.random, clock); let end = false; for (let k = 0; k < 500 && !end; k++) end = !!g.next().done; if (end) break; ({ m, clock } = JSON.parse(JSON.stringify({ m, clock }))); }
  assert.equal(m.phase, 'done'); assert.ok(n > 1 && n < 400, String(n)); assert.ok(m.results.length >= 2);
});
test('les six anciennes caractéristiques deviennent Force et Précision sans rien perdre', () => {
  const old = (n: number) => { let c = 0; for (let l = 1; l < n; l++) c += Math.round((60 + 34 * l + 7.5 * l * l) / 10) * 10; return c; }, now = (n: number) => { let c = 0; for (let l = 0; l < n; l++) c += statCost(l); return c; };
  for (const st of [{ pow: 1, pre: 1, con: 1, bra: 1, bou: 1, res: 1 }, { pow: 9, pre: 3, con: 5, bra: 2, bou: 7, res: 1 }, { pow: 20, pre: 20, con: 20, bra: 20, bou: 20, res: 20 }]) {
    const raw = { coins: 50, stats: st, ball: 'cerise' } as never, p = pr.hydrate(raw); assert.equal(p.coins + now(p.up.pow) + now(p.up.pre), 50 + Object.values(st).reduce((a, n) => a + old(n), 0));
    assert.deepEqual(pr.hydrate(raw), p); const again = pr.hydrate(JSON.parse(JSON.stringify(p))); assert.deepEqual([again.coins, again.up], [p.coins, p.up], 'converti une seule fois'); assert.equal(p.ball, 'cerise');
  }
});
test('dispersion : même règle pour un joueur et un adversaire, toujours dans la zone affichée', () => {
  const P = params({ pow: 60, pre: 30 }), max = spread(P, 1), dev: Record<string, number[]> = { u: [], bot: [] };
  for (let n = 0; n < 400; n++) for (const k of ['u', 'bot']) {
    const m = mk('duel', [{ ...slot(0, 0, k === 'u' ? 'u' : null), P }, slot(1, 0, 'v')], 1), { r, at } = human(m); m.courses[0] = 'chenes'; m.turn!.i = 0;
    if (k === 'u') assert.equal(r.shoot(0, 0, -1000, 5, [], at(5)), null); else { r.decided = [[0, { tick: 5, dx: 0, dy: -1000, mods: 0 }]]; r.advance(at(6)); }
    const s = m.balls[0].seg!.shot, a = Math.atan2(s.dx, -s.dy); assert.ok(Math.abs(a) <= max + 0.002); assert.ok(s.dx * s.dx + s.dy * s.dy <= 1e6); dev[k].push(a);
  }
  const sd = (l: number[]) => Math.sqrt(l.reduce((a, x) => a + x * x, 0) / l.length); assert.ok(Math.abs(sd(dev.u) / sd(dev.bot) - 1) < 0.15, `${sd(dev.u)} ${sd(dev.bot)}`); assert.ok(sd(dev.u) > max / 3);
});
test('adversaires virtuels : variés, et de plus en plus forts et précis', () => {
  assert.ok(RIVALS.length >= 150); assert.equal(new Set(RIVALS.map((r) => r.name)).size, RIVALS.length); assert.ok(new Set(RIVALS.map((r) => r.ball)).size > 20); assert.ok(new Set(RIVALS.map((r) => r.avatar)).size >= 10); assert.equal(new Set(RIVALS.map((r) => r.profile)).size, 5);
  for (const r of RIVALS) assert.ok(r.up.pow >= 0 && r.up.pow <= MAX_STAT && r.up.pre >= 0 && r.up.pre <= MAX_STAT && r.blvl >= 1 && r.blvl <= 5 && r.rec.length === 5, r.name);
  const st = RIVALS.map((r) => statsOf(r.up, r.ball, r.blvl)), n = RIVALS.length, avg = (k: 'pow' | 'pre', a: number, b: number) => st.slice(a, b).reduce((s, x) => s + x[k], 0) / (b - a);
  const by = [0, 1, 2, 3, 4].map((i) => [avg('pow', (i * n / 5) | 0, ((i + 1) * n / 5) | 0), avg('pre', (i * n / 5) | 0, ((i + 1) * n / 5) | 0)]); console.log('Force / Précision par cinquième :', by.map((x) => x.map((y) => y.toFixed(0)).join('/')).join(' ')); for (let i = 1; i < 5; i++) assert.ok(by[i][0] > by[i - 1][0] && by[i][1] > by[i - 1][1]);
});
test('migration Elo : duos et tournois existants sont repris, rien n’est perdu', async () => {
  const { DatabaseSync } = await import('node:sqlite'), { MIGRATIONS } = await import('../src/server/db.ts'), db = new DatabaseSync(':memory:'), n = 4; for (const m of MIGRATIONS.slice(0, n)) db.exec(m);
  db.exec("INSERT INTO ladders VALUES('a','bots',1,1234,1300,9,4,1,3),('a','tour',1,60,90,2,3,0,1); INSERT INTO duos VALUES('a|b','a','b',1100,1150,5,2,1,2),('a|c','a','c',1040,1200,1,1,0,1)"); db.exec(MIGRATIONS[n]);
  const g = (u: string, l: string) => { const r = db.prepare('SELECT rating,peak,w,x FROM ladders WHERE uid=? AND l=?').get(u, l) as Record<string, number>; return r && [r.rating, r.peak, r.w, r.x]; };
  assert.deepEqual([g('a', 'bots'), g('a', 'tour'), g('a', 'botduo'), g('b', 'botduo'), g('c', 'botduo')], [[1234, 1300, 9, 4], [1060, 1090, 2, 3], [1100, 1200, 6, 3], [1100, 1150, 5, 2], [1040, 1200, 1, 1]]); assert.equal(db.prepare('SELECT COUNT(*) AS n FROM duos').get()!.n, 2);
});

test('migration du classement unique : le 1v1 sert de base, rien n’est perdu', async () => {
  const { DatabaseSync } = await import('node:sqlite'), { MIGRATIONS } = await import('../src/server/db.ts'), db = new DatabaseSync(':memory:'), n = MIGRATIONS.findIndex((m) => m.includes("'global',MAX(")); for (const m of MIGRATIONS.slice(0, n)) db.exec(m);
  db.exec("INSERT INTO ladders VALUES('a','bots',1,1234,1300,9,4,1,3),('a','trio',1,1500,1550,3,1,2,5),('a','duel',1,1180,1200,1,2,-1,1),('b','bots',1,1000,1000,0,0,0,0),('b','botduo',1,1120,1160,2,1,1,2),('c','bots',1,1000,1000,0,0,0,0),('d','bots',1,900,1000,1,4,-2,1),('d','trio',1,1400,1400,4,0,4,4); INSERT INTO pairs VALUES('ab','a','b',1050,1060,3,2,1,1); INSERT INTO duos VALUES('ab','a','b',1100,1150,5,2,1,2)"); db.exec(MIGRATIONS[n]);
  const g = (u: string) => { const r = db.prepare("SELECT rating,peak,w,x,best FROM ladders WHERE uid=? AND l='global'").get(u) as Record<string, number>; return [r.rating, r.peak, r.w, r.x, r.best]; };
  assert.deepEqual(g('a'), [1234, 1550, 13, 7, 5]); assert.deepEqual(g('b'), [1120, 1160, 2, 1, 2], 'jamais joué en 1v1 : son autre classement'); assert.deepEqual(g('c'), [1000, 1000, 0, 0, 0]); assert.deepEqual(g('d'), [900, 1400, 5, 4, 4]);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM ladders').get()!.n, 12, 'les anciennes lignes restent'); assert.deepEqual({ ...db.prepare('SELECT w,x FROM duos').get() }, { w: 8, x: 4 });
});

test('atouts : cartes trouvées dans les coffres, sans rien retirer aux anciens joueurs', () => {
  const xp = (l: number) => { let x = 0; for (let i = 1; i < l; i++) x += pr.xpNeed(i); return x; };
  // Un débutant découvre d'abord les pouvoirs simples : à rareté égale, rien au-delà de son niveau + 5, sauf s'il n'y a rien d'autre.
  for (let k = 0; k < 3000; k++) { const p = pr.freshProfile(); p.chests = [0]; for (const c of pr.openChest(p, 0, Math.random)!.cards) assert.ok(!c.isNew || POWERS[c.id].lvl <= 6 || !POWER_IDS.some((id) => POWERS[id].rar === POWERS[c.id].rar && POWERS[id].lvl <= 6 && !p.cards.includes(id)), c.id); }
  for (const type of [0, 2, 5]) for (let k = 0; k < 40; k++) {
    const p = pr.freshProfile(); let n = 0; assert.deepEqual(p.cards, ['impulsion', 'rebond']);
    while (p.cards.length < POWER_IDS.length && n < 1500) { p.chests = [type]; if (n === 40) p.xp = xp(25); const had = [...p.cards], l = pr.openChest(p, 0, Math.random)!; if (!n) assert.ok(l.cards.some((k) => k.isNew), 'le premier coffre donne une nouvelle carte'); n++; for (const k of l.cards) { assert.equal(k.isNew, !had.includes(k.id)); const r = POWERS[k.id].rar; assert.equal(k.shards > 0, k.n < CARD_PACK[r]); assert.equal(p.stock[k.id], k.have); assert.ok(k.have <= CARD_CAP[r]); } assert.equal(new Set(p.cards).size, p.cards.length); }
    assert.ok(POWER_IDS.every((id) => POWERS[id].rar > 2 || p.cards.includes(id)), 'la collection se complète');
  }
  const old = (l: number, powers: string[]) => pr.hydrate({ v: 2, xp: xp(l), powers } as never);
  assert.deepEqual(new Set(old(8, ['impulsion', 'prisme']).cards), new Set(['ancrage', 'prisme', 'impulsion', 'protection', 'huile', 'assistance'])); assert.equal(old(20, ['bouclier', 'retour']).cards.length, 9); assert.deepEqual(old(8, ['impulsion', 'prisme']).powers, ['impulsion', 'prisme']);
  // Cartes limitées : ceux qui les avaient déjà partent avec une réserve, qui n'est ensuite jamais rechargée par une mise à jour.
  const q = old(20, ['bouclier', 'retour']); assert.deepEqual([q.stock.huile, q.stock.prisme, q.stock.ancrage, q.stock.rebond], [2, 4, 8, 12]); q.stock.huile = 0; assert.equal(pr.hydrate(JSON.parse(JSON.stringify(q))).stock.huile, 0);
  const p = pr.freshProfile(); p.xp = xp(30); assert.deepEqual(pr.hydrate(JSON.parse(JSON.stringify(p))).cards, ['impulsion', 'rebond'], 'monter de niveau ne donne plus de carte');
});
test('raretés des atouts : chances exactes, prix, réserve gardée, une seule carte précieuse', () => {
  for (const [type, w] of pr.CARD_W.entries()) { assert.ok(Math.abs(w.reduce((a, x) => a + x, 0) - 100) < 1e-9); assert.equal(w.length, CARD_CAP.length); const n = [0, 0, 0, 0, 0, 0]; for (let k = 0; k < 20000; k++) { const p = pr.freshProfile(); p.cards = [...POWER_IDS]; p.stock = {}; p.chests = [type]; for (const c of pr.openChest(p, 0, Math.random)!.cards) n[POWERS[c.id].rar]++; } w.forEach((x, r) => assert.ok(Math.abs(n[r] / 400 - x) < Math.max(0.12, 1.4 * Math.sqrt(x / 100)) + (r > 2 || r < 1 ? 0.1 : 0.4), `coffre ${type}, rang ${r} : ${n[r] / 400} pour ${x}`)); }
  const range = [[100, 200], [300, 500], [600, 800], [1000, 1500], [2000, 2500], [3000, 4000]]; for (const id of POWER_IDS) { const q = POWERS[id]; assert.ok(q.price >= range[q.rar][0] && q.price <= range[q.rar][1], id); } assert.equal(POWERS.prisme.price, 2000); assert.deepEqual(['confusion', 'invincible', 'assassin', 'prisme'].map((id) => POWERS[id as 'prisme'].rar), [3, 3, 3, 4]);
  const p = pr.freshProfile(); p.coins = 4100; p.stock.prisme = 1; assert.equal(pr.buy(p, 'card', 'prisme'), null); assert.deepEqual([p.coins, p.stock.prisme, p.cards.includes('prisme')], [2100, 2, true]); assert.equal(pr.buy(p, 'card', 'prisme'), null); assert.ok(pr.buy(p, 'card', 'prisme')); p.coins = 50; assert.ok(pr.buy(p, 'card', 'rebond')); assert.ok(pr.buy(p, 'card', 'toString')); assert.equal(p.coins, 50);
  const v = pr.hydrate({ v: 4, powers: ['prisme', 'assassin'], cards: ['prisme', 'assassin', 'belier'], stock: { prisme: 9, assassin: 5, belier: 1 } } as never); assert.deepEqual([v.powers, v.stock], [['prisme', 'belier'], { prisme: 9, assassin: 5, belier: 1 }]);
});
test('cartes limitées : une utilisation en dépense une, la réserve suit d’une manche à l’autre', () => {
  const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0, 'v')]); m.slots[0].powers = ['impulsion', 'huile']; m.slots[0].have = [1, 0]; const { r, at } = human(m); m.courses[0] = 'chenes'; assert.deepEqual(m.balls[0].uses, [1, 0]);
  assert.equal(r.shoot(0, 0, -300, 120, [0, 1], at(120)), null); assert.equal(m.balls[0].seg!.shot.mods, 1, 'une carte épuisée ne fait rien'); assert.deepEqual(m.balls[0].left, [0, 0]);
  r.startRound(1e6, 1); assert.deepEqual(m.balls[0].uses, [0, 0]); assert.deepEqual(m.slots[0].have, [1, 0]); assert.equal(m.balls[1].left, undefined);
});
test('une carte jouée l’est pour tout le match ; une carte gardée reste jouable à la manche suivante', () => {
  for (const have of [undefined, [5, 5]]) { const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0, 'v')]); m.slots[0].powers = ['impulsion', 'huile']; if (have) m.slots[0].have = have; const { r, at } = human(m); m.courses[0] = 'chenes'; assert.deepEqual(m.balls[0].uses, [1, 1]);
    assert.equal(r.shoot(0, 0, -300, 120, [0], at(120)), null); assert.deepEqual(m.balls[0].uses, [0, 1]); r.startRound(1e6, 1); assert.deepEqual(m.balls[0].uses, [0, 1]); assert.deepEqual(m.balls[1].uses, [1, 1]); if (have) assert.deepEqual(m.balls[0].left, [4, 5]);
    assert.equal(m.balls[0].used, 1, 'comptée pour le match'); m.courses[1] = 'chenes'; m.turn!.i = 0; m.phase = 'play'; delete m.balls[0].place; assert.equal(r.shoot(0, 0, -300, 120, [0, 1], m.t0 + 1000), null); assert.equal(m.balls[0].seg!.shot.mods, 64, 'seule la carte gardée compte'); assert.equal(m.balls[0].used, 2); r.startRound(2e6, 2); assert.deepEqual(m.balls[0].uses, [0, 0]); assert.equal(m.balls[0].used, 2); r.startRound(3e6, 0); assert.deepEqual([m.balls[0].uses, m.balls[0].used], [[1, 1], 0], 'nouveau match'); }
});
test('bots : jamais deux fois la même carte dans un match, sur toutes les manches', () => {
  let n = 0; for (let k = 0; k < 14; k++) { const m = mk('duel', [slot(0, 2), slot(1, 2)], 3); const q = playOut(m, Math.random); while (!q.next().done); for (const s of [0, 1]) for (const id of m.slots[s].powers) { const u = m.film!.filter((t) => t[1] === s && t[7] & POWERS[id].mod).length; assert.ok(u <= 1, `${id} ${u}`); n += u; } } assert.ok(n > 0, String(n));
});
test('2v2 et 3v3 : deux balles d’une équipe puis une réponse adverse, la manche s’arrête à égalité', () => {
  for (const [mode, per] of [['duo', 2], ['trio', 3]] as [Mode, number][]) {
    const m = mk(mode, Array.from({ length: 2 * per }, (_, i) => slot(Math.floor(i / per), 0, 'u' + i)), ROUNDS), { r, at } = human(m), [hx, hy] = (m.courses[0] = 'chenes', r.course.hole), o = r.order(); let t = 5;
    for (const good of [true, false, true, true]) { const i = m.turn!.i; m.balls.forEach((b, k) => { delete b.place; delete b.out; if (b.fin === null) Object.assign(b, k === i && good ? { x: hx + 30, y: hy } : { x: 60 + 22 * k, y: 520 }); }); assert.equal(r.shoot(i, good ? -120 : 0, good ? 0 : -11, t, [], at(t)), null); t = m.turn!.at; }
    assert.equal(m.turn!.i, -1); r.advance(at(t + 90)); assert.equal(m.results[0].win, -1); assert.deepEqual(m.wins, [0, 0]); assert.equal(m.balls[o[3]].shots, 1); r.advance(m.until); assert.equal(m.round, 1, 'manche suivante');
  }
});
test('équipes adverses : imprévisibles, plus redoutables en montant, sans être injustes', () => {
  const draw = (lv: number, n: number) => Array.from({ length: 6000 }, () => pr.teamDraw(lv, n, Math.random)), part = (l: number[][], f: (x: number[]) => boolean) => l.filter(f).length / l.length;
  for (const n of [2, 3]) {
    const low = draw(1000, n), high = draw(2000, n), top = (x: number[]) => Math.max(...x); for (const l of [low, high]) for (const x of l) { assert.equal(x.length, n); assert.ok(x.every((r) => r >= pr.FOE_MIN && r <= pr.FOE_MAX)); }
    assert.ok(part(low, (x) => top(x) >= 2000) > 0.03 && part(low, (x) => top(x) >= 2700) > 0.002, 'un champion peut surgir dès 1 000 points'); assert.ok(part(high, (x) => top(x) >= 2500) > 1.4 * part(low, (x) => top(x) >= 1500), 'les redoutables sont plus fréquents en montant');
    for (const [lv, l] of [[1000, low], [2000, high]] as const) { const mine = pr.teamElo(Array(n).fill(lv)), e = l.reduce((a, x) => a + pr.expected(mine, pr.teamElo(x)), 0) / l.length; assert.ok(e > 0.37 && e < 0.53, `${n} joueurs à ${lv} : ${e}`); assert.ok(l.reduce((a, x) => a + top(x) - Math.min(...x), 0) / l.length > 200, 'de vrais écarts dans l’équipe'); }
  }
  const spread = (n: number) => { const l = draw(1500, n); return l.reduce((a, x) => a + Math.max(...x) - Math.min(...x), 0) / l.length; }; assert.ok(spread(3) > spread(2), 'le 3v3 est le plus imprévisible');
});
test('réflexion reprise : même coupé sans cesse, un très bon bot finit par poser sa balle et jouer', () => {
  // Au plus 90 petits pas par processus, comme sur l'hébergement : une réflexion entière de pose en demande bien davantage.
  const c = course('tourbillon'), rnd = rng(3), v = { c, x: c.start[0], y: c.start[1], from: 0, P: params(STANDARD), cfg: { diff: 4, profile: 0, r: 2350 }, mods: 0, behind: false, place: { taken: [] } } as Parameters<typeof think>[0];
  let whole = 0; for (const g = think(v, rng(3)); !g.next().done; ) whole++; assert.ok(whole > 180, 'réflexion longue : ' + whole);
  let memo: Memo = { key: 'a' }, n = 0, plan: Plan | null = null;
  while (!plan && n++ < 30) { const g = think(v, rnd, memo); for (let k = 0; k < 90 && !plan; k++) { const s = g.next(); if (s.done) plan = s.value; } memo = JSON.parse(JSON.stringify(memo)); }
  assert.ok(plan?.at && n > 1 && n < 12, 'terminée en ' + n + ' processus'); assert.ok(JSON.stringify(memo).length < 4000, 'note légère');
});
test('tie-break : toucher le bord de la cible suffit, à un cheveu près non', () => {
  const { m, r } = toTie('duel', [slot(0, 0, 'u'), slot(1, 0, 'v')], 'cible19'), [x, y] = r.course.target!, b = m.balls[0]; delete b.place; delete b.out; b.prev = [180, 800]; b.shots = 3;
  b.x = x + 35; b.y = y - 98; assert.ok(scored(r.course, b), 'partie Devdas – Karim.T du 31 décembre'); assert.equal(r.cap(), 3); b.x = x + 102 + BALL_R + 1; b.y = y; assert.ok(!scored(r.course, b)); assert.equal(r.cap(), 10); b.x = x; b.wet = 50; assert.ok(!scored(r.course, b));
});

/** Chacun pour soi : `plan[i]` = numéro du tir où le joueur i rentre sa balle, 0 = jamais. */
const quatre = (plans: number[][]) => {
  const m = mk('ffa', [0, 1, 2, 3].map((t) => slot(t, 0, 'u' + t)), ROUNDS), { r, at } = human(m); m.kind = 'ranked'; let n = 0; const tours: number[][] = [];
  plans.forEach((plan, z) => { m.courses[m.round] = 'chenes'; if (z) { r.advance(m.until); m.courses[m.round] = 'chenes'; n = m.turn!.at + 5; } else n = 5; const [hx, hy] = course('chenes').hole, l: number[] = []; let g = 0;
    while (m.phase !== 'play' && g++ < 9) r.advance(m.t0); while (m.turn!.i >= 0 && l.length < 60) { const i = m.turn!.i, good = m.balls[i].shots + 1 === plan[i]; delete m.balls[i].place; delete m.balls[i].out; m.balls.forEach((b, k) => { if (b.fin === null) Object.assign(b, { x: 60 + 22 * k, y: 520 }); }); if (good) Object.assign(m.balls[i], { x: hx + 30, y: hy }); assert.equal(r.shoot(i, good ? -120 : 0, good ? 0 : -11, n, [], at(n)), null); l.push(i); n = m.turn!.at; }
    tours.push(l); r.advance(at(m.turn!.at + 90)); }); return { m, tours };
};
test('chacun pour soi : la manche continue pour la 2e et la 3e place, puis s’arrête', () => {
  const { m } = quatre([[1, 3, 2, 0]]); assert.deepEqual(m.results[0].order.map((o) => o.s), [0, 2, 1, 3]); assert.equal(m.results[0].win, 0); assert.deepEqual(spots(m.results[0]), [0, 1, 2, 3]); assert.deepEqual(m.balls.map((b) => b.shots), [1, 3, 2, 3], 'le dernier s’arrête quand la 3e place est prise');
  const e = quatre([[2, 2, 3, 4]]).m; assert.equal(e.results[0].win, -1, 'même nombre de tirs : personne ne gagne la manche'); assert.deepEqual(spots(e.results[0]), [0, 0, 2, 3]);
  const x = quatre([[1, 0, 0, 0]]).m; assert.deepEqual(x.balls.map((b) => b.shots), [1, 1 + EXTRA, 1 + EXTRA, 1 + EXTRA], 'l’attente du premier reste bornée'); assert.equal(x.results[0].win, 0);
});
test('chacun pour soi : classement final de 1 à 4', () => {
  const a = quatre([[1, 3, 2, 0], [1, 2, 3, 0]]).m; assert.equal(a.winner, 0); assert.equal(a.place![0], 0); assert.equal(a.place![3], 3); assert.deepEqual([...a.place!].sort(), [0, 1, 2, 3]); assert.equal(a.place![1], 1, 'à égalité, la dernière manche départage');
  const b = quatre([[1, 2, 3, 4], [1, 2, 4, 3]]).m; assert.deepEqual(b.place, [0, 1, 2, 3].map((k) => [0, 1, 3, 2][k]));
  for (let k = 0; k < 3; k++) { const m = run(mk('ffa', [0, 1, 2, 3].map((t) => slot(t, (t + k) % 5)), ROUNDS)); assert.deepEqual([...m.place!].sort(), [0, 1, 2, 3]); assert.equal(m.place![m.winner], 0); for (const r of m.results) { const f = r.order.filter((o) => o.t !== null); if (f.length === 4) assert.ok(r.order.every((o, i) => !i || o.shots >= r.order[i - 1].shots)); } if (m.tie) { const o = m.tie.order.map((q) => m.slots[q.s].team); o.forEach((t, i) => assert.equal(m.place![t], i, 'le tie-break fixe les premières places')); } }
});
test('chacun pour soi : la place visée suit les balles rentrées', () => { const m = mk('ffa', [0, 1, 2, 3].map((t) => slot(t, 0, 'u' + t)), ROUNDS); human(m); assert.equal(stake(m, 1), 0); m.balls[0].fin = 9; m.balls[0].shots = 2; m.balls[1].shots = 1; m.balls[2].shots = 2; assert.equal(stake(m, 1), 1, 'il peut encore égaler'); assert.equal(stake(m, 2), 2); m.balls[1].fin = 9; m.balls[1].shots = 2; assert.equal(stake(m, 2), 3); m.sem = 'survie'; assert.equal(stake(m, 2), 0); });
