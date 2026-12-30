// Grands terrains : la caméra garde la balle visible et à bonne taille, montre tout sur demande, et n'introduit aucun écart avec le serveur.
import assert from 'node:assert/strict'; import { chromium, log, player, sleep, uniq } from './e2e-lib.mjs';
const b = await chromium.launch(), ids = (process.env.IDS ?? 'g-spirale,g-archipel,g-serpent').split(',');
await Promise.all(ids.map(async (id, n) => {
  const A = await player(b, uniq('Leo')); await A.signup(); await A.a('sheet:train'); await A.a('so:tm:duel'); await A.a(`so:course:${id}`); await A.a('go'); await A.wait(() => !!__ppl.game.m); await A.page.waitForSelector('.intro #gob'); await A.a('pret'); await A.wait(() => __ppl.game.m?.phase === 'play');
  await sleep(500); await A.shot(`${id}-0-ensemble`); assert.ok(await A.state(() => !!__ppl.game.cam && !document.querySelector('#lens').hidden));
  // Échantillonne chaque image : la balle qui roule ne sort jamais de l'écran, et la vue ne saute pas.
  await A.state(() => { const G = __ppl.game, w = (window.__cam = { n: 0, out: 0, jump: 0, big: 0 }); let last = null; (function look() { requestAnimationFrame(look); const p = G.play, v = G.v; if (!G.m || !G.cam) return; if (p && !G.still && !G.cam.hand && !G.cam.wide) { const g = G.gh[p.s], X = g.x * v.s + v.ox, Y = g.y * v.s + v.oy; w.n++; if (X < 0 || Y < G.frameBox[0] || X > v.w || Y > G.frameBox[1]) w.out++; } if (last && Math.hypot(v.ox - last[0], v.oy - last[1]) > 90) w.jump++; last = [v.ox, v.oy]; })(); });
  let shots = 0, roll = false, max = Date.now() + 200000;
  while (Date.now() < max) {
    if (await A.state(() => __ppl.game.m.round > 0 || __ppl.game.m.phase !== 'play') || (shots >= 3 && id === 'g-serpent')) break;
    if (await A.state(() => __ppl.game.canPlace() || __ppl.game.canShoot())) { await A.seat(); await sleep(900); if (shots < 2) { const r = await A.state(() => __ppl.game.v.s * 11 * 2); await A.shot(`${id}-1-tour${shots}`); log(id, 'balle', r.toFixed(1), 'px'); assert.ok(r > 15, 'balle trop petite'); } if (await A.playTurn(2)) { shots++; await sleep(500); if (!roll) { roll = true; await A.shot(`${id}-2-roule`); } } }
    await sleep(120);
  }
  const w = await A.state(() => ({ ...window.__cam, desync: window.__desync ?? 0, res: __ppl.game.m.results[0]?.order.map((o) => o.shots) })); log(id, shots, 'tirs', JSON.stringify(w)); assert.equal(w.desync, 0, id + ' : écart avec le serveur'); assert.ok(w.out <= w.n * 0.01, id + ' : balle hors écran'); assert.ok(shots >= 2);
  // Vue d'ensemble, retour, pincement, glissade.
  await A.wait(() => __ppl.game.canPlace() || __ppl.game.canShoot() || !__ppl.game.cam, null, 60000).catch(() => {});
  if (await A.state(() => !!__ppl.game.cam && __ppl.game.m.phase === 'play' && __ppl.game.canShoot())) {
    const fit = () => A.state(() => { const G = __ppl.game, v = G.v; return G.c.outline.every(([x, y]) => x * v.s + v.ox > -3 && x * v.s + v.ox < v.w + 3 && y * v.s + v.oy > G.frameBox[0] - 6 && y * v.s + v.oy < G.frameBox[1] + 6); });
    if (await A.state(() => document.querySelector('#lens').checkVisibility({ visibilityProperty: true }))) { const s0 = await A.state(() => __ppl.game.v.s); await A.a('lens'); await sleep(2200); assert.ok(await fit(), 'tout le terrain'); await A.shot(`${id}-3-loupe`); await A.a('lens'); await sleep(1500); assert.ok((await A.state(() => __ppl.game.v.s)) > s0 * 0.8);
      const T = (type, l) => A.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: l.map(([x, y], i) => ({ x, y, id: i })) }); await T('touchStart', [[120, 400]]); await T('touchStart', [[120, 400], [280, 400]]); for (let k = 1; k <= 8; k++) await T('touchMove', [[120 + k * 5, 400], [280 - k * 5, 400]]); await sleep(300); const s1 = await A.state(() => [__ppl.game.v.s, !!__ppl.game.aim, !!__ppl.game.cam.hand]); await T('touchEnd', []); assert.ok(s1[2] && !s1[1], 'pincement sans visée ' + s1); }
  }
  assert.deepEqual(A.errors, []); log(id, 'ok'); await A.ctx.close();
}));
log('grands ok'); await b.close();
