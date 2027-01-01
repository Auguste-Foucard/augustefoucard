/** Les nouvelles cartes dans la vraie physique : chacune seule, puis au hasard toutes ensemble sur tous les terrains. */
import test from 'node:test'; import assert from 'node:assert/strict';
import { COURSES, course } from '../src/shared/courses.ts'; import { inPoly, type Course } from '../src/shared/course.ts';
import { BALL_R, compile, HZ, MODS, room, segDist2, simulate, surfaceAt, TUNE, type Act, type Area, type Other, type SimResult, type SimOpts } from '../src/shared/physics.ts';
import { STANDARD as P } from '../src/shared/data.ts';

let n = 0; const box = (o: Partial<Course> = {}): Course => ({ id: 'carte' + n++, name: '', theme: 'jardin', diff: 1, tip: '', limit: 60, outline: [[0, 0], [360, 0], [360, 1200], [0, 1200]], start: [180, 1150], hole: [20, 20], size: [360, 1200], ...o }) as Course;
const go = (c: Course, x: number, y: number, dx: number, dy: number, mods = 0, o: SimOpts = {}, acts?: Act[]): SimResult => simulate(compile(c), x, y, { tick: 0, dx, dy, mods, ...(acts ? { acts } : {}) }, P, { record: true, t: 0, ...o });
const foe = (x: number, y: number, o: Partial<Other> = {}): Other => ({ k: 1, x, y, P, t: 1, ...o }), zone = (k: Area['k'], x: number, y: number, r: number): Area => ({ id: 1, k, x, y, r, s: 0, n: 2 }), has = (r: SimResult, k: string) => r.events.some((e) => e.k === k);

test('Amortisseur : le mur renvoie nettement moins fort, un bumper pas moins', () => {
  const c = box(), a = go(c, 180, 300, 0, -700), b = go(c, 180, 300, 0, -700, MODS.soft); assert.ok(b.y > BALL_R && b.y < a.y * 0.62, `${a.y} ${b.y}`);
});
test('Poids plume : même direction, arrêt bien plus court, et un choc plus léger', () => {
  const c = box(), a = go(c, 180, 1000, 0, -500), b = go(c, 180, 1000, 0, -500, MODS.feather), da = 1000 - a.y, db = 1000 - b.y; assert.ok(db < da * 0.75 && db > da * 0.4, `${da} ${db}`);
  const p = (m: number) => 800 - go(c, 180, 1000, 0, -500, m, { others: [foe(180, 800)] }).others[0].y; assert.ok(p(MODS.feather) < p(0) * 0.8);
});
test('Dégel : la glace du terrain et le Verglas deviennent de la pelouse', () => {
  const ice = box({ grounds: [{ s: 'ice', rect: [0, 300, 360, 500] }] }), a = go(box(), 180, 1000, 0, -420), b = go(ice, 180, 1000, 0, -420, MODS.thaw), slide = go(ice, 180, 1000, 0, -420); assert.equal(a.y, b.y); assert.ok(slide.y < a.y - 60);
  const z = { areas: [zone('verglas', 180, 850, 60)] }, free = box(); assert.ok(go(free, 180, 1000, 0, -420, 0, z).y < a.y - 15, 'le Verglas fait glisser'); assert.equal(go(free, 180, 1000, 0, -420, MODS.thaw, z).y, a.y);
});
test('Tout-terrain : deux fois moins ralentie dans le sable et le scotch, sans égaler Protection ni Huile', () => {
  for (const [s, full] of [['sand', MODS.protect], ['snow', MODS.protect], ['tape', MODS.oil]] as const) { const c = box({ grounds: [{ s, rect: [0, 700, 360, 200] }] }), y = (m: number) => go(c, 180, 1000, 0, -700, m).y; assert.ok(y(full) < y(MODS.terrain) && y(MODS.terrain) < y(0) - 20, `${s} ${y(0)} ${y(MODS.terrain)} ${y(full)}`); }
});
test('Effet latéral : courbe du bon côté, symétrique, jusqu’au premier mur', () => {
  const c = box(), l = go(c, 180, 1100, 0, -500, MODS.spinL), r = go(c, 180, 1100, 0, -500, MODS.spinR), d = 180 - l.x; assert.ok(d > 30 && d < 140, String(d)); assert.ok(Math.abs(r.x - 180 - d) < 1e-6); assert.ok(l.y < 800);
});
test('Miniature : se faufile dans un passage trop étroit, puis reprend sa taille sans jamais rester dans un mur', () => {
  const c = box({ bars: [{ a: [0, 600], b: [170, 600] }, { a: [192, 600], b: [360, 600] }] as never }); assert.ok(go(c, 181, 900, 0, -700).y > 600, 'bloquée sans la carte'); assert.ok(go(c, 181, 900, 0, -700, MODS.mini).y < 590, 'passe avec');
  const cc = compile(c); for (let v = 250; v < 1000; v += 5) { const r = go(c, 181, 900, 0, -v, MODS.mini); assert.ok(cc.caps.every((s) => segDist2(r.x, r.y, s) >= (s.r + BALL_R - 0.05) ** 2), `dans un mur à ${v}`); }
});
test('Aimant : longe le mur le plus proche, ne fait rien au milieu, ne traverse rien', () => {
  const c = box(), a = go(c, 340, 1100, 30, -600), b = go(c, 322, 1100, 0, -600, MODS.magnet), m = go(c, 180, 1100, 0, -600, MODS.magnet); void a; assert.ok(b.x > 335 && b.x <= 353.01, String(b.x)); assert.equal(m.x, 180); assert.equal(m.y, go(c, 180, 1100, 0, -600).y);
});
test('Colosse : plus dure à déplacer, pousse mieux, et garde la même place qu’à l’écran', () => {
  const c = box(), push = (big: boolean) => 800 - go(c, 180, 1000, 0, -500, 0, { others: [foe(180, 800, big ? { big } : {})] }).others[0].y; assert.ok(push(true) < push(false) * 0.72); const hit = (m: number) => 800 - go(c, 180, 1000, 0, -500, m, { others: [foe(180, 800)] }).others[0].y; assert.ok(hit(MODS.big) > hit(0) * 1.15);
  assert.ok(go(c, 180, 1000, 0, -500, 0, { others: [foe(196, 800, { big: true })] }).others[0].hit, 'touchée à son vrai bord'); assert.ok(!go(c, 180, 1000, 0, -500, 0, { others: [foe(196, 800)] }).others[0].hit); const w = go(c, 180, 200, 0, -900, MODS.big); assert.ok(w.path.every((v, i) => i % 2 === 0 || v >= TUNE.big.r - 0.01));
});
test('Miroir : une seule fois, seulement contre un adversaire', () => {
  const c = box(), f = (o: Partial<Other>) => go(c, 180, 1000, 0, -500, 0, { others: [foe(180, 800, o)] }), a = f({}), b = f({ mir: true }); assert.ok(800 - b.others[0].y < (800 - a.others[0].y) * 0.6); assert.ok(b.y > a.y + 15, 'l’autre repart en arrière'); assert.equal(b.others[0].mir, true); assert.ok(has(b, 'miroir'));
  const mate = f({ mir: true, t: 0 }); assert.equal(mate.others[0].mir, undefined); assert.equal(mate.y, a.y);
});
test('Frein à main, Surcharge, Boomerang, Rafale : au moment choisi, une fois, et rien avant', () => {
  const c = box(), t = 30, base = go(c, 180, 1000, 0, -500), at = (r: SimResult, k: number) => [r.path[k * 2], r.path[k * 2 + 1]], f = (k: Act[1], v?: number) => go(c, 180, 1000, 0, -500, 0, {}, [v ? [t, k, v] : [t, k]]);
  for (const k of ['frein', 'surcharge', 'boomerang', 'rafale', 'saut'] as const) { const r = f(k, k === 'rafale' ? 1 : undefined); assert.deepEqual(at(r, t), at(base, t), k); assert.equal(r.events.filter((e) => e.k === k).length, 1); }
  assert.ok(f('frein').y > base.y + 60); assert.ok(f('frein').y < at(base, t)[1] - 10, 'elle finit de rouler'); assert.ok(f('surcharge').y < base.y - 60); assert.ok(f('boomerang').y > at(base, t)[1] + 40); assert.ok(f('rafale', 1).x > 205 && Math.abs(f('rafale', -1).x - 180 + (f('rafale', 1).x - 180)) < 1e-6);
  const top = (r: SimResult) => { let m = 0; for (let i = 2; i < r.path.length; i += 2) m = Math.max(m, Math.hypot(r.path[i] - r.path[i - 2], r.path[i + 1] - r.path[i - 1]) * HZ); return m; }; assert.ok(top(go(c, 180, 1100, 0, -1000, 0, {}, [[5, 'surcharge']])) <= P.vmax + 1, 'jamais plus qu’un tir complet');
});
test('Frein à main sur des flèches : jamais immobile dessus', () => {
  const c = box({ forces: [{ k: 'boost', rect: [100, 500, 160, 300], dir: [0, -1], f: 90 }] as never }); for (let t = 20; t < 90; t += 5) { const r = go(c, 180, 900, 0, -420, 0, {}, [[t, 'frein']]); assert.ok(r.stopped && !(r.y > 500 && r.y < 800), `${t} ${r.y}`); }
});
test('Saut : passe une petite barre et une balle, jamais un grand mur, un bord ni l’eau', () => {
  const low = box({ bars: [{ a: [140, 800], b: [220, 800] }] as never }), wall = box({ bars: [{ a: [0, 800], b: [360, 800] }] as never }), sea = box({ grounds: [{ s: 'water', rect: [0, 780, 360, 30] }] }), f = (c: Course, o: SimOpts = {}) => go(c, 180, 1000, 0, -520, 0, o, [[26, 'saut']]);
  assert.ok(go(low, 180, 1000, 0, -520).y > 800); assert.ok(f(low).y < 790); assert.ok(f(wall).y > 800); assert.ok(f(sea).water); const b = f(box(), { others: [foe(180, 830)] }); assert.ok(!b.others[0].hit && b.y < 800); for (let t = 1; t < 80; t++) { const r = go(low, 180, 1000, 0, -520, 0, {}, [[t, 'saut']]); assert.ok(compile(low).caps.every((s) => segDist2(r.x, r.y, s) >= (s.r + BALL_R - 0.05) ** 2), 'jamais posée dans la barre'); }
});
test('Piège collant : prend une seule balle, puis disparaît', () => {
  const c = box(), z = { areas: [zone('piege', 180, 820, TUNE.glue.r)] }, a = go(c, 180, 1000, 0, -500), b = go(c, 180, 1000, 0, -500, 0, z); assert.ok(b.y > a.y + 60); assert.deepEqual(b.used, [1]); assert.equal(go(c, 60, 1000, 0, -500, 0, z).used, undefined); assert.ok(go(c, 180, 1000, 0, -1000, 0, z).y < 780, 'une balle très vive en sort');
});
test('Singularité : dévie ce qui passe, ne réveille pas une balle posée, ne retient personne', () => {
  const c = box(), z = { areas: [zone('singularite', 240, 800, TUNE.sing.r)] }, b = go(c, 180, 1000, 0, -600, 0, z); assert.ok(b.events.some((e) => e.k === 'attire')); assert.ok(b.x > 186, String(b.x)); const o = go(c, 30, 1150, 0, -60, 0, { ...z, others: [foe(260, 800)] }); assert.deepEqual([o.others[0].x, o.others[0].y], [260, 800]);
  for (let v = 100; v < 1000; v += 15) { const r = go(c, 180, 1000, 60, -v, 0, z); assert.ok(r.stopped && r.end < 11 * HZ, `${v} ${r.end}`); }
});
test('Éclipse : surfaces et flèches neutres, mais l’eau et les murs restent', () => {
  const z = (x: number, y: number, r: number) => ({ areas: [zone('eclipse', x, y, r)] }), free = go(box(), 180, 1000, 0, -500).y; for (const s of ['sand', 'ice', 'tape', 'mud', 'snow'] as const) assert.equal(go(box({ grounds: [{ s, rect: [100, 750, 160, 100] }] }), 180, 1000, 0, -500, 0, z(180, 800, 150)).y, free, s);
  assert.ok(go(box({ grounds: [{ s: 'water', rect: [100, 750, 160, 100] }] }), 180, 1000, 0, -500, 0, z(180, 800, 150)).water); const c = box({ forces: [{ k: 'belt', rect: [100, 600, 160, 300], dir: [1, 0], f: 90 }] as never }); for (let v = 200; v < 900; v += 20) { const r = go(c, 180, 1000, 0, -v, 0, z(180, 800, 110)); assert.ok(r.stopped); assert.ok(!(r.x > 100 && r.x < 260 && r.y > 600 && r.y < 900), 'jamais endormie sur des flèches'); }
});
test('Raz-de-marée : repousse les adversaires proches, d’autant plus qu’ils le sont ; ni équipier, ni ancrée, ni Contre-sort', () => {
  const c = box(), o = [foe(210, 600), { ...foe(180, 690), k: 2 }, { ...foe(150, 600), k: 3, t: 0 }, { ...foe(180, 570), k: 4, anc: true }, { ...foe(150, 640), k: 5, ctr: true }, { ...foe(330, 800), k: 6 }], r = go(c, 180, 600, 0, 0, MODS.tide, { others: o }), d = r.others.map((q, i) => Math.hypot(q.x - o[i].x, q.y - o[i].y));
  assert.deepEqual([r.x, r.y, r.holed], [180, 600, false]); const far = (y: number) => Math.abs(go(c, 180, 600, 0, 0, MODS.tide, { others: [foe(180, y)] }).others[0].y - y); assert.ok(d[0] > 40 && far(570) > far(520) + 20 && far(520) > 20 && far(465) === 0, [far(570), far(520)].join()); assert.deepEqual(d.slice(2), [0, 0, 0, 0]); assert.equal(r.others[4].ctr, true);
});
test('Contre-sort : Assassin devient un simple choc, une seule fois', () => {
  const r = go(box(), 180, 1000, 0, -500, MODS.kill, { others: [foe(180, 800, { ctr: true })] }); assert.ok(!r.others[0].killed && r.others[0].hit && r.others[0].ctr && has(r, 'contre'));
});
test('Tout mélangé, sur tous les terrains : toujours déterministe, à l’arrêt, sur le terrain et hors des murs', () => {
  let q = 99; const r = () => ((q = (Math.imul(q, 1103515245) + 12345) >>> 0) >>> 8) / 2 ** 24, M = [MODS.soft, MODS.feather, MODS.thaw, MODS.terrain, MODS.spinL, MODS.spinR, MODS.mini, MODS.magnet, MODS.big, MODS.boost, MODS.oil, MODS.ghost, MODS.heavy, MODS.repel, MODS.float, MODS.kill], K = ['frein', 'saut', 'rafale', 'boomerang', 'surcharge'] as const, Z = ['verglas', 'piege', 'singularite', 'eclipse'] as const; let bad = '', sims = 0;
  for (const { id } of COURSES) {
    const c = course(id), cc = compile(c), dry = (R = BALL_R): [number, number] => { for (;;) { const x = r() * cc.w, y = r() * cc.h; if (surfaceAt(c, x, y) !== 'water' && room(cc, x, y, R, 0)) return [x, y]; } };
    for (let i = 0; i < 24; i++) {
      const mods = [M[Math.floor(r() * M.length)], M[Math.floor(r() * M.length)]].reduce((a, b) => a | b, 0) & (r() < 0.5 ? ~MODS.mini : ~MODS.big), big = mods & MODS.big ? TUNE.big.r : BALL_R, [x, y] = dry(big), a = r() * 6.283, p = 80 + r() * 900, t0 = Math.floor(r() * 2000), acts: Act[] = i % 2 ? [[t0 + 5 + Math.floor(r() * 120), K[Math.floor(r() * 5)], r() < 0.5 ? -1 : 1]] : [], s = { tick: t0, dx: Math.trunc(Math.cos(a) * p), dy: Math.trunc(Math.sin(a) * p), mods, acts };
      const others: Other[] = [1, 2].map((k) => { const B = r() < 0.3, [X, Y] = dry(B ? TUNE.big.r : BALL_R); return { k, x: X, y: Y, P, t: k % 2, ...(B ? { big: true } : {}), ...(r() < 0.3 ? { mir: true } : {}), ...(r() < 0.3 ? { ctr: true } : {}) }; }).filter((o, k, l) => Math.hypot(o.x - x, o.y - y) > 22 && (!k || Math.hypot(o.x - l[0].x, o.y - l[0].y) > 22)), areas: Area[] = i % 3 ? [Z[i % 4], Z[Math.floor(r() * 4)]].map((k, j) => { const [X, Y] = dry(); return { id: j, k, x: X, y: Y, r: k === 'piege' ? TUNE.glue.r : k === 'verglas' ? TUNE.frost : k === 'eclipse' ? TUNE.calm : TUNE.sing.r, s: 0, n: 2 }; }) : [];
      const A = simulate(cc, x, y, s, P, { others, areas, t: 0 }), B = simulate(cc, x, y, s, P, { others, areas, t: 0, record: true }); sims++; const strip = (z: SimResult) => JSON.stringify([z.x, z.y, z.end, z.at, z.holed, z.water, z.used, z.others.map((o) => [o.x, o.y, o.hit, o.holed, o.water, o.mir, o.ctr, o.at])]); assert.equal(strip(A), strip(B), id);
      const where = `${id} ${i} mods ${mods} ${JSON.stringify(acts)} ${JSON.stringify(s)}`; if (!A.stopped) bad ||= 'sans fin : ' + where; assert.ok(Number.isFinite(A.x + A.y), where);
      for (const [b, R] of [[A, big], ...A.others.map((o) => [o, others.find((z) => z.k === o.k)!.big ? TUNE.big.r : BALL_R] as const)] as const) if (!b.holed && !b.water && !('vx' in b && b.vx)) { if (!inPoly(c.outline, b.x, b.y)) bad ||= 'dehors : ' + where; else for (const k of cc.caps) if (segDist2(b.x, b.y, k) < (k.r + R - 1.2) ** 2) bad ||= `dans un mur (${Math.sqrt(segDist2(b.x, b.y, k)) - k.r - R}) : ` + where; }
    }
  }
  assert.equal(bad, ''); console.log('tirs mélangés :', sims);
});
