/** Les nouveaux atouts, dans le vrai moteur de match. */
import test from 'node:test'; import assert from 'node:assert/strict';
import { addCourse } from '../src/shared/courses.ts'; import type { Course } from '../src/shared/course.ts';
import { newMatch, playOut, Runner, type Mode, type Slot } from '../src/shared/match.ts';
import { BALL_R, compile, dazed, spread, FIELD_R, HZ, MODS, simulate, type SimResult } from '../src/shared/physics.ts';
import { segOf } from '../src/shared/film.ts'; import { params, POWERS, STANDARD, statsOf, type PowerId } from '../src/shared/data.ts';

const P = STANDARD, base: Course = { id: 'essai', name: 'Essai', theme: 'jardin', diff: 1, tip: '', limit: 60, outline: [[20, 20], [340, 20], [340, 580], [20, 580]], start: [180, 520], hole: [60, 60], tee: [100, 490, 160, 70] };
const lac: Course = { ...base, id: 'essai-lac', grounds: [{ s: 'water', rect: [20, 200, 320, 160] }] }; addCourse(base); addCourse(lac); addCourse({ ...base, id: 'essai-cible', target: [180, 100] });
const slot = (team: number, powers: PowerId[]): Slot => ({ uid: 'u' + team + powers.join(), name: 'J', avatar: 'balle', ball: 'atlas', lvl: 1, team, P, powers });
function setup(mode: Mode, slots: Slot[], id = 'essai') {
  const out: Record<string, any>[] = [], m = newMatch({ id: 'm', room: 'r', mode, kind: 'friendly', std: true, bo: 2, slots, courses: [id, id], mort: true }), r = new Runner(m, () => 0.5, (e) => out.push(structuredClone(e)));
  r.startRound(0, 0); m.phase = 'play'; const at = (t: number) => m.t0 + (t * 1000) / HZ + 1;
  const put = (i: number, x: number, y: number) => Object.assign(m.balls[i], { x, y, prev: [x, y], shots: 1, place: undefined, out: undefined }) && (delete m.balls[i].place, delete m.balls[i].out);
  const turn = (i: number) => { m.turn = { i, at: m.turn!.at, end: m.turn!.at + 3000 }; m.balls[i].rest = m.turn.at; };
  const shoot = (i: number, dx: number, dy: number, pw: number[] = []) => { turn(i); const t = m.turn!.at; assert.equal(r.shoot(i, dx, dy, t, pw, at(t)), null); };
  const card = (i: number, k = 0) => { turn(i); const t = m.turn!.at; return r.power(i, k, t, at(t)); };
  return { m, r, out, put, turn, shoot, at, card };
}

test('Répulsion : l’onde pousse les adversaires, épargne l’équipier, et le champ tient jusqu’au tir suivant', () => {
  const g = setup('duo', [slot(0, ['repulsion', 'huile']), slot(0, []), slot(1, []), slot(1, [])]); g.put(0, 180, 330); g.put(1, 150, 300); g.put(2, 215, 300); g.put(3, 60, 520);
  g.shoot(0, 0, -20, [0]); const b = g.m.balls; assert.equal(b[0].rep, 1); assert.deepEqual([b[1].x, b[1].y], [150, 300]); assert.ok(b[2].x > 235 && b[2].y < 295, JSON.stringify(b[2])); assert.equal(b[0].uses[0], 0);
  // Une balle adverse lancée vers elle ne la déplace pas, et ne s'arrête pas dans le champ.
  const [x, y] = [b[0].x, b[0].y]; g.put(3, 180, 500); g.shoot(3, 0, -420); assert.deepEqual([b[0].x, b[0].y], [x, y]); assert.ok(Math.hypot(b[3].x - x, b[3].y - y) > FIELD_R - 4, JSON.stringify(b[3])); assert.equal(g.m.balls[3].seg!.o!.find((o) => o[0] === 0)![3], 1);
  const hard = setup('duel', [slot(0, ['repulsion']), slot(1, [])]); hard.put(0, 180, 330); hard.put(1, 180, 520); hard.shoot(0, 0, -20, [0]); const p = [hard.m.balls[0].x, hard.m.balls[0].y]; hard.shoot(1, 0, -1000); assert.deepEqual([hard.m.balls[0].x, hard.m.balls[0].y], p, 'même un tir à pleine force ne la bouge pas');
  g.shoot(0, 300, 0); assert.equal(b[0].rep, undefined, 'le champ s’éteint au tir suivant');
});
test('Répulsion : le champ laisse le trou accessible et peut pousser à l’eau', () => {
  const c = compile(base), o = [{ k: 1, x: 84, y: 60, P, t: 1, rep: true }]; let ok = 0; for (let v = 200; v < 1000; v += 20) if (simulate(c, 60, 300, { tick: 0, dx: 0, dy: -v, mods: 0 }, P, { others: o, t: 0 }).holed) ok++; assert.ok(ok >= 2, `trou atteint ${ok} fois`);
  const g = setup('duel', [slot(0, ['repulsion']), slot(1, [])], 'essai-lac'); g.put(0, 180, 420); g.put(1, 180, 375); g.shoot(0, 0, -30, [0]); assert.ok(!g.m.balls[1].out && !g.m.balls[1].place); assert.deepEqual([g.m.balls[1].x, g.m.balls[1].y], [180, 375], 'poussé dans l’eau : il revient à sa place');
});
test('Incoulable : flotte, repart de l’eau, puis l’effet disparaît', () => {
  const g = setup('duel', [slot(0, ['incoulable']), slot(1, [])], 'essai-lac'), b = g.m.balls[0]; g.put(0, 180, 420); g.put(1, 60, 540);
  g.shoot(0, 0, -330, [0]); assert.ok(b.y > 200 && b.y < 360 && b.pen === 0, JSON.stringify(b)); const y = b.y;
  g.shoot(1, 20, 0); g.shoot(0, 0, -40); assert.equal(b.pen, 1, 'trop court : elle coule'); assert.deepEqual([b.x, b.y], [180, 420], 'retour au dernier endroit sec');
  b.uses[0] = 1; g.shoot(1, -20, 0); g.shoot(0, 0, -330, [0]); assert.ok(Math.abs(b.y - y) < 1); g.shoot(1, 20, 0); g.shoot(0, 0, -420); assert.ok(b.y < 200 && b.pen === 1, 'la terre ferme est rejointe');
  g.shoot(1, -20, 0); g.shoot(0, 0, 500); assert.equal(b.pen, 2, 'sans carte, elle coule de nouveau');
});
test('Assassin : le premier adversaire touché repart du départ, tirs gardés ; l’équipier n’a rien', () => {
  const g = setup('duo', [slot(0, ['assassin']), slot(0, []), slot(1, []), slot(1, [])]), b = g.m.balls; g.put(0, 180, 480); g.put(1, 180, 430); g.put(2, 60, 300); g.put(3, 300, 300); b[2].shots = 3;
  b[0].fx = { kil: 1 }; g.shoot(0, 0, -300); assert.ok(!b[1].out && b[1].y < 425, 'équipier poussé normalement'); assert.equal(b[0].fx, undefined, 'un seul tir, même sans victime');
  b[0].fx = { kil: 1 }; g.put(0, 60, 480); g.put(2, 60, 380); b[2].shots = 3; g.shoot(0, 0, -400); assert.ok(b[2].out && b[2].place && b[2].shots === 3, JSON.stringify(b[2])); assert.ok(b[0].y < 370, 'sa balle poursuit sa route');
  const c = compile(base), r = simulate(c, 60, 500, { tick: 0, dx: 0, dy: -700, mods: MODS.kill }, P, { t: 0, others: [{ k: 1, x: 60, y: 420, P, t: 1 }, { k: 2, x: 60, y: 340, P, t: 1 }] }); assert.deepEqual(r.others.map((o) => !!o.killed), [true, false], 'une seule élimination par tir');
});
test('Fantôme traverse, Bélier propulse, Échange permute', () => {
  const c = compile(base), hit = (mods: number, x = 180): SimResult => simulate(c, 180, 500, { tick: 0, dx: 0, dy: -330, mods }, P, { t: 0, others: [{ k: 1, x, y: 420, P, t: 1 }] });
  const n = hit(0), f = hit(MODS.ghost), h = hit(MODS.heavy); assert.ok(!f.others[0].hit && f.y < 400); assert.ok(h.others[0].y < n.others[0].y - 40 && h.y < n.y - 40, JSON.stringify([n.y, h.y, n.others[0].y, h.others[0].y]));
  for (let v = 100; v < 500; v += 7) { const r = simulate(c, 180, 500, { tick: 0, dx: 0, dy: -v, mods: MODS.ghost }, P, { t: 0, others: [{ k: 1, x: 180, y: 400, P, t: 1 }] }); assert.ok(Math.hypot(r.x - r.others[0].x, r.y - r.others[0].y) > 2 * BALL_R - 0.6, `jamais deux balles l’une sur l’autre (${v})`); }
  // Échange : rien sans contact ; au contact, sa balle prend la place de l'autre, qui part là où le tir a commencé.
  const g = setup('duel', [slot(0, ['echange']), slot(1, [])]), b = g.m.balls; g.put(0, 180, 500); g.put(1, 80, 90); g.turn(0); assert.match(g.r.power(0, 0, 0, g.at(g.m.turn!.at)) ?? '', /avant de tirer/, 'plus jamais à distance'); assert.equal(b[0].uses[0], 1);
  g.shoot(0, 0, -200, [0]); assert.equal(b[0].uses[0], 0); assert.deepEqual([b[1].x, b[1].y], [80, 90], 'manqué : chacun reste où il est');
  for (const [dx, off] of [[0, 0], [12, 8], [-20, -6]]) { b[0].uses[0] = 1; g.put(0, 180, 500); g.put(1, 180 + off, 380); g.shoot(0, dx, -420, [0]); assert.deepEqual([b[0].x, b[0].y, b[1].x, b[1].y], [180 + off, 380, 180, 500], `échange ${dx}`); assert.equal(b[0].shots >= 1, true); }
  const no = (f: () => void) => { b[0].uses[0] = 1; g.put(0, 180, 500); g.put(1, 180, 380); delete b[1].fx; delete b[1].inv; delete b[1].anc; f(); g.shoot(0, 0, -420, [0]); assert.ok(!(b[0].x === 180 && b[0].y === 380 && b[1].y === 500)); };
  no(() => { b[1].inv = 1; }); no(() => { b[1].anc = 1; }); assert.deepEqual([b[1].x, b[1].y], [180, 380]); no(() => { b[1].fx = { ctr: 1 }; }); assert.equal(b[1].fx?.ctr, undefined, 'Contre-sort dépensé');
  const d = setup('duo', [slot(0, ['echange']), slot(0, []), slot(1, []), slot(1, [])]); d.put(0, 180, 500); d.put(1, 180, 380); d.put(2, 40, 90); d.put(3, 320, 90); d.shoot(0, 0, -420, [0]); assert.ok(d.m.balls[1].y < 380, 'un équipier est poussé, pas échangé');
});
test('Assassin : en préparation pendant son tir, actif au début de son tour suivant, éteint après ce tir', () => {
  const g = setup('duo', [slot(0, ['assassin']), slot(0, []), slot(1, []), slot(1, [])]), b = g.m.balls; [[60, 480], [300, 540], [60, 380], [330, 300]].forEach(([x, y], i) => g.put(i, x, y));
  assert.equal(g.r.power(0, 0, 0, g.at(g.m.turn!.at)) === null, g.m.turn!.i === 0, 'à son tour seulement'); b[0].uses[0] = 1; delete b[0].fx;
  assert.equal(g.card(0), null); assert.deepEqual([b[0].fx, b[0].uses[0]], [{ pre: 1 }, 0]); assert.equal(g.out.at(-1)!.t, 'cast', 'tous les joueurs le voient'); assert.equal(g.out.at(-1)!.balls[0].fx.pre, 1);
  g.r.shoot(0, 0, -400, g.m.turn!.at, [], g.at(g.m.turn!.at)); assert.ok(!b[2].out && b[2].y < 380, 'pendant la préparation, un simple choc'); assert.equal(b[0].seg!.f! & 128, 128, 'visible dans le film');
  for (let n = 0; n < 3; n++) { assert.deepEqual(b[0].fx, { pre: 1 }); assert.notEqual(g.m.turn!.i, 0); g.shoot(g.m.turn!.i, 0, -20); } assert.equal(g.m.turn!.i, 0); assert.deepEqual(b[0].fx, { kil: 1 }, 'actif au début de son tour');
  assert.ok(g.card(0), 'une seule fois'); g.put(0, 60, 480); g.put(2, 60, 380); g.shoot(0, 0, -400); assert.ok(b[2].out && b[2].place); assert.equal(b[0].fx, undefined);
  // Le temps s'écoule : il est perdu avec le tour. Dernier tir de la manche : la carte est refusée, et gardée.
  const s = setup('duel', [slot(0, ['assassin']), slot(1, [])]); s.put(0, 60, 480); s.put(1, 300, 300); s.turn(0); s.m.balls[0].fx = { kil: 1 }; s.r.advance(s.at(s.m.turn!.end + 200)); assert.equal(s.m.turn!.i, 1); assert.equal(s.m.balls[0].fx, undefined);
  s.m.balls[0].shots = 99; assert.match(s.card(0)!, /Trop tard/); assert.equal(s.m.balls[0].uses[0], 1); s.m.balls[0].shots = 1; s.m.balls[1].fin = 5; assert.match(s.card(0)!, /adversaire/); assert.equal(s.m.balls[0].uses[0], 1);
});
test('Protections : actives dès l’activation, pendant tous les tours des autres, éteintes au début de son prochain tour', () => {
  for (const [id, key] of [['bouclier', 'gar'], ['miroir', 'mir'], ['colosse', 'col']] as const) for (const mode of ['duel', 'duo', 'ffa', 'trio'] as const) {
    const n = { duel: 2, duo: 4, ffa: 4, trio: 6 }[mode], g = setup(mode, Array.from({ length: n }, (_, i) => slot(mode === 'duo' ? i >> 1 : mode === 'trio' ? Math.floor(i / 3) : i, i ? [] : [id]))), b = g.m.balls; b.forEach((_, i) => g.put(i, 50 + i * 50, 300 + (i % 2) * 200));
    assert.equal(g.card(0), null, id); assert.ok(b[0].fx?.[key], 'tout de suite'); assert.ok(g.card(0), 'pas deux fois'); g.r.shoot(0, 30, -60, g.m.turn!.at, [], g.at(g.m.turn!.at));
    for (let k = 1; k < n; k++) { assert.ok(b[0].fx?.[key], `${id} ${mode} tour ${k}`); assert.notEqual(g.m.turn!.i, 0); g.shoot(g.m.turn!.i, 20, -20); } assert.equal(g.m.turn!.i, 0); assert.equal(b[0].fx, undefined, `${id} ${mode}`);
  }
  // Un joueur rentre entre-temps : la protection ne dure pas un tour de trop.
  const g = setup('ffa', [0, 1, 2, 3].map((i) => slot(i, i ? [] : ['miroir']))), b = g.m.balls; b.forEach((_, i) => g.put(i, 60 + i * 70, 400)); g.card(0); g.r.shoot(0, 0, -30, g.m.turn!.at, [], g.at(g.m.turn!.at)); b[2].fin = 9; b[3].fin = 9; g.shoot(1, 0, -20); assert.equal(g.m.turn!.i, 0); assert.equal(b[0].fx, undefined);
});
test('Zones posées : elles disparaissent au début du bon tour, même si un joueur a fini entre-temps', () => {
  for (const [id, laps] of [['verglas', 2], ['piege', 2], ['singularite', 1], ['eclipse', 1]] as const) for (const out of [false, true]) {
    const g = setup('ffa', [0, 1, 2, 3].map((i) => slot(i, i ? [] : [id]))), b = g.m.balls; b.forEach((_, i) => g.put(i, 60 + i * 75, 540)); g.turn(0); const t = g.m.turn!.at; assert.equal(g.r.power(0, 0, t, g.at(t), 1, [200, 300]), null, id);
    for (let l = 1; l <= laps; l++) { for (let k = 0; k < (out && l > 1 ? 3 : 4); k++) { assert.ok(g.m.areas?.length, `${id} tour ${l}.${k}`); g.shoot(g.m.turn!.i, 10, 0); } assert.equal(g.m.turn!.i, 0); if (out && l === 1) b[3].fin = 9; } assert.equal(g.m.areas, undefined, `${id} ${out}`);
  }
});
test('Bouclier : Assassin devient un simple choc, jusqu’à son prochain tour, sans user le Contre-sort', () => {
  const c = compile(base), hit = (o: object, mods: number = MODS.kill) => simulate(c, 180, 500, { tick: 0, dx: 0, dy: -500, mods }, P, { record: true, t: 0, others: [{ k: 1, x: 180, y: 420, P, t: 1, ...o }] });
  assert.ok(hit({}).others[0].killed); const r = hit({ gar: true }), n = hit({}, 0); assert.ok(!r.others[0].killed && r.others[0].hit); assert.deepEqual([r.x, r.y, r.others[0].x, r.others[0].y], [n.x, n.y, n.others[0].x, n.others[0].y], 'le même choc que sans carte'); assert.equal(r.events.filter((e) => e.k === 'garde').length, 1); assert.ok(!hit({ gar: true, ctr: true }).others[0].ctr, 'Contre-sort gardé');
  const g = setup('duel', [slot(0, ['bouclier']), slot(1, ['assassin'])]), b = g.m.balls; g.put(0, 180, 480); g.put(1, 60, 540); assert.equal(g.card(0), null); assert.equal(b[0].fx?.gar, 1, 'avant même de tirer'); g.shoot(0, 0, -200); assert.ok(b[0].seg!.shot.mods & MODS.shield, 'son tir traverse les obstacles mobiles'); assert.equal(b[0].fx?.gar, 1);
  g.put(0, 180, 300); g.put(1, 180, 400); g.turn(1); b[1].fx = { kil: 1 }; g.shoot(1, 0, -300); assert.ok(!b[0].out && !b[0].place && b[0].y < 300, 'toujours là'); assert.equal(b[1].fx, undefined, 'Assassin est dépensé'); assert.equal(g.m.turn!.i, 0); assert.equal(b[0].fx?.gar, undefined, 'éteint à son tour');
  g.shoot(0, 0, -20); g.put(0, 180, 300); g.put(1, 180, 400); b[1].fx = { kil: 1 }; g.shoot(1, 0, -300); assert.ok(b[0].out && b[0].place, 'plus protégé');
  // À quatre : il tient pendant les tours des deux adversaires et de l'équipier.
  const q = setup('duo', [slot(0, ['bouclier']), slot(0, []), slot(1, []), slot(1, [])]), z = q.m.balls; [[180, 480], [60, 540], [300, 540], [330, 540]].forEach(([x, y], i) => q.put(i, x, y)); q.card(0); q.shoot(0, 0, -100); const seen: unknown[] = []; for (let n = 0; n < 3; n++) { seen.push(z[0].fx?.gar); q.shoot(q.m.turn!.i, 0, -20); } assert.deepEqual(seen, [1, 1, 1]); assert.equal(q.m.turn!.i, 0); assert.equal(z[0].fx, undefined);
});
test('Invincible : ni Assassin, ni poussée, ni pénalité d’eau, jusqu’à la fin de la manche', () => {
  const g = setup('duel', [slot(0, ['invincible']), slot(1, ['assassin'])], 'essai-lac'), b = g.m.balls, cast = (i: number) => g.r.power(i, 0, 0, g.at(g.m.turn!.at)); g.put(0, 180, 420); g.put(1, 180, 480);
  g.turn(1); assert.ok(g.r.power(0, 0, 0, g.at(g.m.turn!.at)), 'seulement à son tour'); g.turn(0); assert.equal(cast(0), null); assert.equal(b[0].inv, 1); assert.equal(b[0].uses[0], 0); assert.equal(g.out.at(-1)!.t, 'cast'); assert.equal(g.m.turn!.i, 0, 'il joue ensuite');
  g.shoot(1, 0, -140, [0]); assert.ok(!b[0].out && !b[0].place, 'Assassin rebondit'); assert.ok(b[0].y < 420, 'mais le choc compte'); assert.equal(b[1].seg!.o![0][3], 2);
  g.put(0, 180, 380); b[0].inv = 1; g.put(1, 180, 440); g.shoot(1, 0, -520); assert.ok(!b[0].place, 'poussée à l’eau : elle revient, sans repasser par le départ'); assert.deepEqual([b[0].x, b[0].y], [180, 380]);
  g.put(1, 60, 540); g.shoot(0, 0, -300); assert.equal(b[0].pen, 0); assert.deepEqual([b[0].x, b[0].y], [180, 380]); delete b[0].inv; g.shoot(0, 0, -300); assert.equal(b[0].pen, 1, 'sans la carte, l’eau pénalise');
  b[0].inv = 1; g.r.startRound(1e6, 1); assert.equal(g.m.balls[0].inv, undefined, 'la manche suivante repart de zéro');
});
test('Confusion : le prochain tir de chaque adversaire s’ouvre, même tout doux, puis tout redevient normal', () => {
  const pro = params({ pow: 130, pre: 110 }); assert.equal(spread(pro, 0.2), 0); assert.ok(spread(dazed(pro), 0.2) > 0.06 && spread(dazed(pro), 0.2) < 0.12); assert.ok(spread(dazed(pro), 1) > spread(pro, 1)); assert.equal(dazed(pro).vmax, pro.vmax);
  const g = setup('duo', [slot(0, ['confusion']), slot(0, []), slot(1, []), slot(1, [])]), b = g.m.balls; g.put(0, 60, 540); g.put(1, 120, 540); g.put(2, 180, 480); g.put(3, 300, 300); g.turn(0); assert.equal(g.r.power(0, 0, 0, g.at(g.m.turn!.at)), null); assert.deepEqual(b.map((x) => x.daze), [undefined, undefined, 1, 1]);
  b[0].uses[0] = 1; assert.ok(g.r.power(0, 0, 0, g.at(g.m.turn!.at)), 'pas deux fois sur les mêmes'); assert.equal(b[0].uses[0], 1);
  (g.r as unknown as { rnd: () => number }).rnd = () => 0.9; g.shoot(2, 0, -200); assert.ok(b[2].seg!.shot.dx !== 0, 'dévié'); assert.equal(b[2].daze, undefined); assert.equal(b[3].daze, 1); g.shoot(2, 0, -200); assert.equal(b[2].seg!.shot.dx, 0, 'le tir suivant est exact');
});
test('En solitaire et au tie-break, ces atouts ne se dépensent pas pour rien', () => {
  const g = setup('duel', [slot(0, ['assassin']), slot(1, [])], 'essai-cible'); g.put(0, 180, 480); g.put(1, 60, 300); g.m.tb = [0, 1]; g.m.balls[0].shots = 0; g.shoot(0, 0, -200, [0]); assert.equal(g.m.balls[0].uses[0], 1);
});
test('Des parties entières se jouent avec tous les atouts aux mains des bots', () => {
  let n = 0, seed = 7; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), ids = Object.keys(POWERS) as PowerId[];
  for (let k = 0; k < 6; k++) { const S = [0, 1, 2, 3].map((i): Slot => ({ uid: null, name: 'B' + i, avatar: 'balle', ball: 'atlas', lvl: 1, team: i >> 1, P: params(statsOf({ pow: 10, pre: 10 }, 'atlas', 1)), powers: [ids[(k * 2 + i) % ids.length], ids[(k * 5 + i * 3 + 7) % ids.length]], bot: { diff: 3, profile: i, r: 1700 } }));
    const m = newMatch({ id: 'x' + k, room: 'r', mode: 'duo', kind: 'friendly', std: true, bo: 2, slots: S, courses: ['archipel', 'essai-lac'], mort: true }); let used = 0; const g = playOut(m, rnd); while (!g.next().done); for (const b of m.balls) used += b.used; n += used; assert.equal(m.phase, 'done'); assert.ok(m.winner >= 0); }
  console.log('atouts dépensés en dernière manche :', n);
});
test('Ancrage : immobile jusqu’à son prochain tir, mais Assassin l’élimine toujours', () => {
  const c = compile(base), hit = (anc: boolean, mods = 0) => simulate(c, 180, 500, { tick: 0, dx: 0, dy: -500, mods }, P, { t: 0, others: [{ k: 1, x: 180, y: 420, P, t: 1, ...(anc ? { anc: true } : {}) }] }), at = (r: SimResult) => [r.others[0].x, r.others[0].y];
  assert.ok(hit(false).others[0].y < 410, 'sans ancre, elle part'); assert.ok(hit(true).y > 420, 'la balle qui tape rebondit'); for (const m of [0, MODS.heavy, MODS.repel, MODS.boost, MODS.ghost]) assert.deepEqual(at(hit(true, m)), [180, 420], 'atout ' + m); assert.ok(hit(true, MODS.kill).others[0].killed);
  for (let v = 100; v < 500; v += 7) { const r = simulate(c, 180, 500, { tick: 0, dx: 0, dy: -v, mods: MODS.ghost }, P, { t: 0, others: [{ k: 1, x: 180, y: 400, P, t: 1, anc: true }] }); assert.ok(at(r).join() === '180,400' && Math.hypot(r.x - 180, r.y - 400) > 2 * BALL_R - 0.6, `fantôme arrêté dessus (${v})`); }
  const g = setup('duel', [slot(0, ['ancrage']), slot(1, ['assassin', 'echange'])]), b = g.m.balls; g.put(0, 180, 500); g.put(1, 60, 540); const t = g.m.turn!.at;
  g.shoot(0, 0, -600); assert.equal(b[0].anc, undefined); assert.equal(g.r.power(0, 0, t + 30, g.at(t + 30)), null); assert.equal(b[0].anc, 1); const p = [b[0].x, b[0].y];
  g.put(1, p[0], p[1] + 70); g.turn(1); g.shoot(1, 0, -900, [1]); assert.deepEqual([b[0].x, b[0].y], p); assert.equal(b[0].anc, 1);
  g.put(1, p[0], p[1] + 70); b[1].fx = { kil: 1 }; g.shoot(1, 0, -500); assert.ok(b[0].out && b[0].place && !b[0].anc, 'éliminée par Assassin');
  g.put(0, 180, 300); b[0].anc = 1; g.shoot(0, 0, -50); assert.equal(b[0].anc, undefined, 'libre dès son tir suivant');
});
test('Les bots jouent vraiment leurs cartes immédiates, au début de leur tour, avant de viser', () => {
  const n: Record<string, number> = { invincible: 0, confusion: 0 };
  for (let g = 0; g < 14; g++) for (const id of ['invincible', 'confusion'] as PowerId[]) {
    const S = [0, 1].map((team): Slot => ({ uid: null, name: 'B' + team, avatar: 'balle', ball: 'atlas', lvl: 1, team, P: params(statsOf({ pow: 10, pre: 10 }, 'atlas', 1)), powers: [id], bot: { diff: 1, profile: team, r: 1000 } }));
    const m = newMatch({ id: 'carte' + g, room: 'r', mode: 'duel', kind: 'friendly', std: true, bo: 2, slots: S, courses: ['archipel', 'essai-lac'], mort: true }); let now = 1, aimed = -1;
    const r = new Runner(m, Math.random, (e: any) => { if (e.t === 'aim') aimed = m.turn!.at; if (e.t === 'cast' || e.t === 'swap') { n[id]++; assert.ok(r.tick(now) >= m.turn!.at, 'pas avant son tour'); assert.notEqual(aimed, m.turn!.at, 'avant de viser'); } });
    r.startRound(1, 0); while (m.phase !== 'done') { while (r.work(() => false, now)); now = r.nextWake(now); r.advance(now); }
  }
  console.log('cartes immédiates jouées par les bots', JSON.stringify(n)); assert.ok(n.invincible > 4 && n.confusion > 4, JSON.stringify(n));
});
test('Bouclier en solo : actif tout de suite, éteint après le tir ; les effets en cours se retrouvent dans le film', () => {
  const g = setup('solo', [slot(0, ['bouclier', 'assassin'])]), b = g.m.balls[0]; g.put(0, 180, 480); assert.equal(g.r.power(0, 0, 500, g.at(500)), null); assert.equal(b.fx?.gar, 1); assert.ok(g.r.power(0, 1, 500, g.at(500)), 'Assassin ne sert à rien seul'); assert.equal(b.uses[1], 1);
  assert.equal(g.r.shoot(0, 0, -200, 510, [], g.at(510)), null); assert.ok(b.seg!.shot.mods & MODS.shield); assert.equal(b.fx, undefined); const t = g.m.film!.at(-1)!; assert.equal(segOf(t).f, 64); assert.deepEqual(segOf(JSON.parse(JSON.stringify(t))), { ...b.seg!, o: [] });
});
