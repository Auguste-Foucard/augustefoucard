import test from 'node:test';
import assert from 'node:assert/strict';
import { COURSES, course } from '../src/shared/courses.ts';
import { compile, simulate, spread, HZ, HOLE_R, segDist2, surfaceAt, sinT } from '../src/shared/physics.ts';
import { RIVALS } from '../src/shared/rivals.ts';
import { forceOf, params, POWERS, speedOf, STANDARD, statsOf, statVal } from '../src/shared/data.ts';
import { nav, distAt, think, skillOf, plannedBounces } from '../src/shared/ai.ts';
import { sizeOf, inPoly } from '../src/shared/course.ts';

import { own, play, rng, scatter } from './partie.ts';
import { execFile } from 'node:child_process'; import { promisify } from 'node:util'; import { availableParallelism } from 'node:os';

test('sinT est précis', () => { for (let i = -50; i < 50; i++) assert.ok(Math.abs(sinT(i / 37) - Math.sin((i / 37) * 2 * Math.PI)) < 1e-6); });

test('chaque parcours : départ et trou valides et reliés', () => {
  for (const c0 of COURSES) for (const c of [c0, course(c0.id + '~m')]) {
    assert.ok(inPoly(c.outline, ...c.start) && inPoly(c.outline, ...c.hole), c.id);
    assert.notEqual(surfaceAt(c, ...c.start), 'water'); assert.notEqual(surfaceAt(c, ...c.hole), 'water');
    assert.ok(distAt(nav(c), ...c.start) < 5000, c.id + ' relié ' + distAt(nav(c), ...c.start));
  }
});

test('4 000 tirs aléatoires : déterministes, jamais hors du terrain ni dans un mur', () => {
  const r = rng(7);
  for (const c of COURSES) {
    const cc = compile(c);
    let x = c.start[0], y = c.start[1], t = 0;
    for (let i = 0; i < 400; i++) {
      const a = r() * 6.283, p = 0.1 + r() * 0.9, s = { tick: t, dx: Math.trunc(Math.cos(a) * p * 1000), dy: Math.trunc(Math.sin(a) * p * 1000), mods: Math.floor(r() * 32) };
      const A = simulate(cc, x, y, s, STANDARD, { record: true }), B = simulate(cc, x, y, s, STANDARD);
      assert.deepEqual([A.x, A.y, A.end, A.holed], [B.x, B.y, B.end, B.holed]);
      assert.ok(inPoly(c.outline, A.x, A.y), `${c.id} hors terrain ${A.x},${A.y}`);
      assert.ok(!c.solids?.some((q) => inPoly(q.p, A.x, A.y)), c.id + ' dans un mur');
      for (let k = 0; k < A.path.length; k += 2) assert.ok(inPoly(c.outline, A.path[k], A.path[k + 1]), c.id + ' traverse une bordure');
      if (A.holed) { x = c.start[0]; y = c.start[1]; } else { x = A.x; y = A.y; }
      t = A.end + 30;
    }
  }
});

test('un rebond à 45° sur bois est symétrique et amorti', () => {
  const c = { id: 't', name: '', theme: 'jardin', diff: 1, tip: '', limit: 60, outline: [[0, 0], [360, 0], [360, 600], [0, 600]], start: [100, 300], hole: [350, 590] } as never as Parameters<typeof compile>[0];
  const s = simulate(compile(c), 100, 100, { tick: 0, dx: 500, dy: -500, mods: 0 }, STANDARD, { record: true });
  const w = s.events.find((e) => e.k === 'wall')!;
  assert.ok(Math.abs(w.y - 7) < 0.01 && Math.abs(w.x - 193) < 4, `${w.x},${w.y}`);
  const i = w.t * 2, dx = s.path[i + 20] - s.path[i + 2], dy = s.path[i + 21] - s.path[i + 3];
  assert.ok(dy > 0 && dy / dx > 0.75 && dy / dx < 0.95, 'angle ' + dy / dx);
});

test('Force et Précision changent réellement le tir', () => {
  const long = compile({ id: 'long', name: '', theme: 'jardin', diff: 1, tip: '', limit: 60, outline: [[0, 0], [360, 0], [360, 600], [0, 600]], start: [180, 590], hole: [15, 15] } as never), base = params({ pow: 60, pre: 30 }), top = params({ pow: 120, pre: 100 });
  const len = (P: typeof base) => { const p = simulate(long, 180, 580, { tick: 0, dx: 0, dy: -1000, mods: 0 }, P, { record: true }).path; let d = 0; for (let i = 2; i < p.length; i += 2) d += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return d; };
  assert.ok(len(top) > 1.6 * len(base), 'le double de Force porte bien plus loin'); assert.equal(statVal('pow', 0), 60); assert.equal(statVal('pre', 0), 30); assert.equal(statVal('pow', 20), 120); assert.equal(statVal('pre', 20), 100);
  const deg = (P: typeof base, p: number) => (spread(P, p) * 180) / Math.PI; console.log('zone de tir ±°, 60/30 :', [0.2, 0.5, 1].map((p) => deg(base, p).toFixed(1)).join(' '), '; 120/100 :', [0.2, 0.5, 1].map((p) => deg(top, p).toFixed(1)).join(' '));
  // La Précision est un seuil : exact jusqu'à elle, puis de plus en plus ouvert, sans marche. La Force ne change que le maximum.
  for (const [pow, pre] of [[60, 30], [108, 74], [100, 100], [130, 110]]) { const P = params({ pow, pre }), a = (n: number) => (spread(P, speedOf(n) / P.vmax) * 180) / Math.PI; assert.ok(Math.abs(P.vmax - speedOf(pow)) < 1e-9); console.log(`${pow}/${pre}`, [10, 30, 50, 74, 75, 85, 100, pow].filter((n) => n <= pow).map((n) => `${n} % ±${a(n).toFixed(2)}°`).join('  '));
    for (let n = 1; n <= pow; n += 0.5) { if (n <= pre - 0.01) assert.equal(a(n), 0, `${pow}/${pre} à ${n} %`); else if (n > pre + 0.5) assert.ok(a(n) > a(n - 0.5)); assert.ok(a(n) - a(n - 0.5) < 0.35, 'jamais de marche'); }
    const Q = params({ pow, pre: Math.min(110, pre + 16) }), R = params({ pow: Math.min(130, pow + 20), pre }); assert.equal(Q.vmax, P.vmax); assert.equal(R.sure, P.sure); for (const n of [30, pre, pow]) { const go = (Z: typeof P) => simulate(long, 180, 580, { tick: 0, dx: 0, dy: (-1000 * speedOf(n)) / Z.vmax, mods: 0 }, Z); assert.ok(Math.abs(go(P).y - go(R).y) < 0.01 && Math.abs(go(P).y - go(Q).y) < 0.01, 'même pourcentage, même tir'); } }
  assert.ok(top.aim > base.aim);
});

test('un trou : lente elle tombe, trop rapide elle passe', () => {
  const c = course('chenes'), cc = compile(c);
  assert.ok(simulate(cc, c.hole[0] - 60, c.hole[1], { tick: 0, dx: 220, dy: 0, mods: 0 }, STANDARD).holed);
  assert.ok(simulate(cc, c.hole[0] - 60, c.hole[1], { tick: 0, dx: 1000, dy: 0, mods: 0 }, STANDARD, { record: true }).events.some((e) => e.k === 'lip'));
  assert.ok(HOLE_R > 7 && POWERS.ancrage.uses === 1);
});

const GRADES: [string, number][] = [1000, 1200, 1400, 1600, 1800, 2050, 2350].map((r) => [String(r), r]);
test('dosage : le même tir à force égale avec toutes les balles, doux au début, puissant à la fin', () => {
  const c = { ...course('pre'), id: 'piste', outline: [[10, 10], [350, 10], [350, 590], [10, 590]] as [number, number][], bars: [], bumps: [], solids: [], grounds: [], forces: [], hole: [30, 30] as [number, number] }, cc = compile(c), at = (n: number, pow: number) => { const P = params({ pow, pre: 130 }); return 570 - simulate(cc, 180, 570, { tick: 0, dx: 0, dy: -Math.round((1000 * speedOf(n)) / P.vmax), mods: 0 }, P).y; };
  for (const n of [10, 20, 30, 45, 60]) { const l = [60, 90, 120, 130].map((p) => at(n, p)); assert.ok(Math.max(...l) - Math.min(...l) < 3, `${n} % : ${l}`); }
  assert.ok(at(10, 130) > 15 && at(10, 130) < 40); assert.ok(at(30, 130) > 110 && at(30, 130) < 180); assert.ok(at(60, 130) > 340 && at(60, 130) < 460);
  for (let n = 1; n < 150; n++) { assert.ok(speedOf(n + 1) > speedOf(n)); assert.ok(Math.abs(forceOf(speedOf(n)) - n) < 0.01); } assert.ok(speedOf(150) > 1.5 * speedOf(100));
});
test('les bots finissent tous les parcours, et chaque niveau fait mieux que le précédent', async () => {
  const avg: number[] = [], hio: number[] = [], res: [string, number, number, number][][] = [], todo = GRADES.map(([, r], k) => ({ r, k }));
  await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, async () => { for (let q = todo.shift(); q; q = todo.shift()) res[q.k] = JSON.parse((await promisify(execFile)(process.execPath, [new URL('partie.ts', import.meta.url).pathname, String(q.r)], { maxBuffer: 1e7 })).stdout); }));
  GRADES.forEach(([name, r], k) => {
    avg.push(res[k].reduce((a, x) => a + x[1], 0) / res[k].length); hio.push(res[k].reduce((a, x) => a + x[3], 0));
    console.log(name, avg.at(-1)!.toFixed(2) + ' tirs,', hio.at(-1) + ' trous en un,', res[k].map(([id, s, d]) => `${id}:${s.toFixed(1)}${d ? '!' + d : ''}`).join(' '));
    if (r >= 1200) for (const [id, , dnf] of res[k]) assert.ok(dnf <= 1, id + ' non terminé en ' + name); if (r >= 1500) assert.ok(res[k].reduce((a, x) => a + x[2], 0) <= 1, 'parties non finies en ' + name); // une mauvaise série reste possible, surtout sur les parcours où la balle tourne longtemps
  });
  // Huit parties par parcours et par niveau : l'erreur type d'un écart est d'environ 0,04 tir. Deux niveaux voisins peuvent donc se toucher, pas deux niveaux espacés.
  for (let d = 1; d < avg.length; d++) { assert.ok(avg[d] < avg[d - 1] + 0.1, avg.join(' ')); if (d > 1) assert.ok(avg[d] < avg[d - 2], avg.join(' ')); }
  assert.ok(hio[6] > hio[3] && hio[3] > hio[0]);
});
test('le jugement progresse point par point, sans palier', () => {
  for (let r = 800; r < 2400; r += 10) { const a = skillOf(r), b = skillOf(r + 10); assert.ok(b.ang < a.ang && b.pow < a.pow && b.blunder < a.blunder && b.sims > a.sims && plannedBounces(r + 10) >= plannedBounces(r), String(r)); }
});
test('aucun bot parfait : même le mieux classé manque parfois un tir facile, le débutant bien plus souvent', () => {
  const c = { id: 'facile', name: '', theme: 'jardin', diff: 1, tip: '', limit: 60, outline: [[0, 0], [360, 0], [360, 600], [0, 600]], start: [180, 540], hole: [180, 260], bars: [], grounds: [] } as never as Parameters<typeof compile>[0], N = 400, cc = compile(c);
  const fail = (r: number) => { let k = 0; for (let i = 0; i < N; i++) { const P = own(r, i % 5), g = think({ c, x: 180, y: 540, from: 0, P, cfg: { diff: 1, profile: i % 5, r }, mods: 0, behind: false }, rng(i * 31 + r)); let q = g.next(); while (!q.done) q = g.next(); if (!simulate(cc, 180, 540, scatter(q.value.shot, P, rng(i + 7)), P).holed) k++; } return k / N; };
  const f = [900, 1500, 2100, 2400].map(fail); console.log('tir facile manqué', f.map((x) => (x * 100).toFixed(0) + ' %').join(' > '));
  assert.ok(f[3] >= 0.015, 'le meilleur se rate aussi'); assert.ok(f[0] > f[1] && f[1] > f[2] && f[2] > f[3] - 0.02, f.join(' ')); for (let r = 800; r <= 3000; r += 100) assert.ok(skillOf(r).blunder >= 0.03, String(r));
});
test('même temps de réaction pour tous : aucun réflexe caché', () => {
  const c = course('chenes'), t = (r: number) => { let s = 0; for (let i = 0; i < 40; i++) { const g = think({ c, x: c.start[0], y: c.start[1], from: 0, P: STANDARD, cfg: { diff: 1, profile: i % 5, r }, mods: 0, behind: false }, rng(i)); let q = g.next(); while (!q.done) q = g.next(); assert.ok(q.value.shot.tick >= 0.8 * HZ); s += q.value.shot.tick; } return s / 40 / HZ; };
  assert.ok(Math.abs(t(900) - t(2100)) < 0.08, `${t(900)} ${t(2100)}`);
});
test('départage : le bot arrête sa balle près du centre, de mieux en mieux', () => {
  const c = { id: 'cible', name: '', theme: 'jardin', diff: 1, tip: '', limit: 60, outline: [[0, 0], [360, 0], [360, 600], [0, 600]], start: [180, 540], hole: [15, 15], bars: [{ a: [120, 330], b: [240, 330], r: 6 }], grounds: [{ s: 'sand', circle: [70, 220, 40] }] } as never as Parameters<typeof compile>[0], goal: [number, number] = [180, 170];
  const d = GRADES.map(([, r]) => { let s = 0; for (let i = 0; i < 200; i++) { const g = think({ c, x: 180, y: 540, from: 0, P: own(r, i % 5), cfg: { diff: 1, profile: i % 5, r }, mods: 0, behind: false, target: goal }, rng(i + 5)); let q = g.next(); while (!q.done) q = g.next(); const e = simulate(compile(c), 180, 540, scatter(q.value.shot, own(r, i % 5), rng(i + 99)), own(r, i % 5)); s += Math.hypot(e.x - goal[0], e.y - goal[1]); } return s / 200; });
  console.log('écart moyen au centre', d.map((x) => x.toFixed(0)).join(' > ')); for (let i = 1; i < d.length; i++) assert.ok(d[i] < d[i - 1] * 1.06, d.join(' ')); for (let i = 2; i < d.length; i++) assert.ok(d[i] < d[i - 2], d.join(' '));
});
test('chocs entre balles : déterministes, sans jamais traverser un mur ni une autre balle', () => {
  const r = rng(11); let hits = 0, wet = 0, holed = 0;
  for (const c of COURSES) { const cc = compile(c), spots: [number, number][] = []; while (spots.length < 40) { const p: [number, number] = [r() * sizeOf(c)[0], r() * sizeOf(c)[1]]; if (inPoly(c.outline, ...p) && !c.solids?.some((q) => inPoly(q.p, ...p)) && surfaceAt(c, ...p) !== 'water' && cc.caps.every((k) => segDist2(p[0], p[1], k) > (k.r + 7) ** 2)) spots.push(p); }
    for (let i = 0; i < 400; i++) {
      const [A, B, C] = [0, 1, 2].map((k) => spots[(i * 7 + k * 13) % 40]), far = [A, B, C].every((p, k, l) => l.every((q, j) => j <= k || Math.hypot(p[0] - q[0], p[1] - q[1]) > 15)); if (!far) continue;
      const a = Math.atan2(B[1] - A[1], B[0] - A[0]) + (r() - 0.5) * 0.12, p = 0.2 + r() * 0.8, s = { tick: i * 50, dx: Math.trunc(Math.cos(a) * p * 1000), dy: Math.trunc(Math.sin(a) * p * 1000), mods: 0 }, others = [{ k: 1, x: B[0], y: B[1], P: STANDARD }, { k: 2, x: C[0], y: C[1], P: STANDARD }];
      const q = simulate(cc, ...A, s, STANDARD, { others, record: true }), z = simulate(cc, ...A, s, STANDARD, { others }); assert.deepEqual([q.x, q.y, q.end, q.others.map((o) => [o.x, o.y, o.holed, o.water])], [z.x, z.y, z.end, z.others.map((o) => [o.x, o.y, o.holed, o.water])]);
      for (const l of [q.path, ...q.others.map((o) => o.path)]) for (let k = 0; k < l.length; k += 2) assert.ok(inPoly(c.outline, l[k], l[k + 1]), c.id + ' traverse une bordure'); for (const o of q.others) { if (o.hit) hits++; if (o.water) wet++; if (o.holed) holed++; if (!o.hit && !c.movers) /* un obstacle mobile peut l’avoir poussée */ assert.deepEqual([o.x, o.y], [o.path[0], o.path[1]]); }
    } }
  console.log('chocs', hits, 'poussées dans l’eau', wet, 'poussées dans le trou', holed); assert.ok(hits > 500 && wet > 20 && holed > 5);
});
test('choc plein axe : la balle visée part, la tienne prend sa place ; en biais, les deux s’écartent', () => {
  const c = { id: 'choc', name: '', theme: 'jardin', diff: 1, tip: '', limit: 60, outline: [[0, 0], [360, 0], [360, 600], [0, 600]], start: [180, 540], hole: [15, 15] } as never as Parameters<typeof compile>[0], cc = compile(c), o = (x: number) => [{ k: 1, x, y: 300, P: STANDARD }], s = { tick: 0, dx: 0, dy: -350, mods: 0 };
  const a = simulate(cc, 180, 400, s, STANDARD, { others: o(180) }); assert.ok(a.others[0].hit && !a.others[0].water && a.others[0].y < 280 && Math.abs(a.y - 300) < 21, JSON.stringify([a.x, a.y]));
  const b = simulate(cc, 180, 400, s, STANDARD, { others: o(189) }); assert.ok(b.others[0].hit && b.x < 175 && b.others[0].x > 195);
  const fast = simulate(cc, 180, 500, { ...s, dy: -1000 }, STANDARD, { others: o(180) }); assert.ok(fast.others[0].hit, 'à pleine vitesse, rien n’est traversé');
  assert.ok(!simulate(cc, 180, 400, s, STANDARD, { others: o(200) }).others[0].hit);
});
test('en équipe : quand un équipier a rentré sa balle, un bon bot gêne l’adversaire, un débutant n’y pense pas, et personne ne pousse l’adversaire dans le trou', () => {
  const c = { id: 'garde', name: '', theme: 'jardin', diff: 1, tip: '', limit: 60, outline: [[0, 0], [360, 0], [360, 600], [0, 600]], start: [180, 540], hole: [180, 100], bars: [], grounds: [] } as never as Parameters<typeof compile>[0], cc = compile(c), foe = { x: 180, y: 260 };
  const help = (r: number) => { let good = 0, bad = 0; const N = 60; for (let i = 0; i < N; i++) { const P = own(r, i % 5), others = [{ k: 2, ...foe, P: STANDARD, foe: true }], g = think({ squad: true, guard: [2], c, x: 90, y: 480, from: 0, P, cfg: { diff: 1, profile: i % 5, r }, mods: 0, behind: true, mort: true, others }, rng(i + r)); let q = g.next(); while (!q.done) q = g.next(); const e = simulate(cc, 90, 480, scatter(q.value.shot, P, rng(i + 3)), P, { others }), o = e.others.find((z) => z.k === 2), x = o?.x ?? foe.x, y = o?.y ?? foe.y; if (o?.holed) bad++; else if (Math.hypot(x - 180, y - 100) > 175 || (!e.holed && !e.water && segDist2(e.x, e.y, { ax: x, ay: y, bx: 180, by: 100 }) < (2.4 * 7) ** 2)) good++; } return [good / N, bad / N]; };
  const [hi, hb] = help(2300), [mid] = help(1700), [lo] = help(950); console.log('adversaire gêné', hi, mid, lo, 'poussé dans le trou', hb); assert.ok(hi > 0.6 && hi > lo + 0.25 && mid > lo, `${hi} ${mid} ${lo}`); assert.ok(hb < 0.08, String(hb));
});
