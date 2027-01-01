// Trait de visée peint à l'écran, avec le vrai geste : longueur, épaisseur et ouverture selon la force, la Précision et quatre profils. Puis la finesse du doigt.
import assert from 'node:assert/strict'; import { chromium, log, player, sleep, uniq } from './e2e-lib.mjs'; import { forceOf, params, speedOf } from '../src/shared/data.ts'; import { spread } from '../src/shared/physics.ts';
const b = await chromium.launch(), A = await player(b, uniq('Leo')); await A.signup(); await A.a('sheet:train'); await A.a('so:tm:duel'); await A.a('so:course:chenes'); await A.a('go'); await A.wait(() => !!__ppl.game.m); await A.ready(); await A.wait(() => __ppl.game.canPlace(), null, 60000); await A.seat(); A.cdp = await A.ctx.newCDPSession(A.page);
const T = (type, x, y) => A.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }), P0 = await A.state(() => ({ w: innerWidth, h: innerHeight }));
await A.state(() => { const G = __ppl.game; for (const k of Object.getOwnPropertyNames(Object.getPrototypeOf(G))) if (/^on[A-Z]/.test(k) || k === 'setMatch') G[k] = () => {}; const m = G.m; m.turn.end = 1e9; m.courses[m.round] = 'pre'; G.show('pre'); const q = m.balls[G.me]; q.x = 180; q.y = 440; delete q.place; delete q.out; m.balls.forEach((o, k) => { if (k !== G.me) { o.x = 40; o.y = 560; o.out = true; } }); });
const c1 = (n) => Math.sqrt(0.09 + 0.0044 * n) - 0.3, x = P0.w / 2, y = P0.h * 0.4, now = () => A.state(() => { const a = __ppl.game.aim; return { p: a.p, dx: a.dx, dy: a.dy }; });
/** Largeur peinte à la distance d de la balle, en unités du terrain, et longueur du trait. */
const paint = () => A.state(() => new Promise((ok) => requestAnimationFrame(() => { const G = __ppl.game, q = G.m.balls[G.me], v = G.v, k = G.dpr, a = G.aim, W = 90, get = () => { const o = []; for (let d = 9; d < 420; d += 3) { const r = []; for (let w = -W; w <= W; w++) { const X = Math.round(((q.x + a.dx * d - a.dy * w / 2) * v.s + v.ox) * k), Y = Math.round(((q.y + a.dy * d + a.dx * w / 2) * v.s + v.oy) * k), c = G.g.getImageData(X, Y, 1, 1).data; r.push(c[3]); } o.push(r); } return o; }; const l = get(); ok(l.map((r) => [r.filter((z) => z > 14).length / 2, Math.max(...r)])); })));
const prof = async (pow, pre) => { const P = params({ pow, pre }); await A.state((P) => { const G = __ppl.game; G.m.slots[G.me].P = P; }, P); return { P, max: await A.state((y) => __ppl.game.span(y), y) }; };
const pullTo = async (n, pow, max) => { const L = 12 + (c1(n) / c1(pow)) * (max - 12); await T('touchMove', x, y + L); await sleep(50); return L; };
for (const [pow, pre] of [[108, 74], [60, 30], [100, 100], [130, 110]]) {
  const { P, max } = await prof(pow, pre), seen = []; await T('touchStart', x, y); await T('touchMove', x, y + 25);
  for (const n of [5, 15, 20, 30, 40, 50, 58, 74, 75, 85, 100, 108, pow].filter((n, i, l) => n <= pow && l.indexOf(n) === i)) {
    await pullTo(n, pow, max); const a = await now(), pc = forceOf(a.p * P.vmax); assert.ok(Math.abs(pc - n) < 0.8, `${n} demandé, ${pc}`); assert.ok(Math.abs(a.dx) < 0.01 && a.dy < -0.99);
    const l = await paint(), cut = l.findIndex((q) => q[0] <= 1), vis = cut < 0 ? l : l.slice(0, cut), len = 9 + 3 * vis.length, near = l[1]?.[0], far = l[Math.floor(vis.length * 0.75)]?.[0]; seen.push({ n, len, near, far, open: (spread(P, a.p) * 180) / Math.PI });
    if (pow === 108) await A.shot(`trait-${String(n).padStart(3, '0')}`);
  }
  log(`${pow}/${pre}`, seen.map((s) => `${s.n}%: long ${s.len} large ${s.near}→${s.far} ±${s.open.toFixed(1)}°`).join(' | '));
  const l20 = seen.find((s) => s.n === 20); assert.ok(l20.len >= 54 && l20.len <= 72, `20 % : deux balles et demie, ${l20.len}`);
  seen.forEach((s, i) => { if (i) assert.ok(s.len > seen[i - 1].len - 7, 'plus fort, plus long'); if (s.n > 10 && s.n <= pre) assert.ok(s.near >= 3 && s.far <= 7, `bande droite à ${s.n} %`); if (s.n >= pre + 10) assert.ok(s.far > 7, `éventail à ${s.n} %`); });
  // On relâche la pression du doigt : le trait retrouve aussitôt sa largeur normale.
  await pullTo(Math.min(pre, pow) * 0.9, pow, max); const back = await paint(), v = back.filter((q) => q[0] > 1); assert.ok(v[Math.floor(v.length * 0.75)][0] <= 7, 'refermé'); await T('touchMove', x, y + 2); await T('touchEnd'); await sleep(40);
}
// Finesse : un point d'écran ne change jamais la force de plus de deux points, même quand le geste commence tout en bas.
for (const [name, Y, dir] of [['milieu', P0.h * 0.4, 1], ['tout en bas', P0.h - 90, 1], ['bas vers le haut', P0.h - 90, -1]]) for (const [pow, pre] of [[60, 30], [108, 74], [130, 110]]) {
  const { P } = await prof(pow, pre); await T('touchStart', x, Y); await T('touchMove', x, Y + dir * 32); let last = 0, worst = 0, top = 0; for (let d = 33; Y + dir * d < P0.h - 6 && d < 290; d += 3) { await T('touchMove', x, Y + dir * d); const a = await now(), n = forceOf(a.p * P.vmax); if (last) worst = Math.max(worst, Math.abs(n - last) / 3); last = n; top = Math.max(top, n); } await T('touchMove', x, Y + dir * 2); await T('touchEnd'); await sleep(40);
  log(name, `${pow}/${pre}`, 'au plus', worst.toFixed(2), '% par point, jusqu’à', top.toFixed(0) + ' %'); assert.ok(worst <= 1.8, name + ' ' + worst);
}
// Collection : statistiques à soi, bonus de la balle, total, et comparaison avec une autre balle.
const B = await player(b, uniq('Lia')); await B.signup(); await sleep(500); await B.state(() => { const p = __ppl.S.me.p; p.up = { pow: 10, pre: 11 }; p.balls.vinyle = { lvl: 1 }; p.ball = 'vinyle'; }); await B.a('tab:coll'); await B.a('coll:stats'); await sleep(300); await B.shot('stats'); assert.match(await B.page.textContent('.li.stat'), /90 à toi \+ \d+ de ta balle = \d+/); await B.a('coll:balls'); await B.page.locator('[data-a="ball:atlas"]').first().tap(); await sleep(600); await B.shot('compare'); assert.match(await B.page.textContent('.vsb'), /−\d+/); assert.deepEqual(B.errors, []);
assert.deepEqual(A.errors.filter((e) => !/willReadFrequently/.test(e)), []); log('trait ok'); await b.close();
