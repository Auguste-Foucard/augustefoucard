// À chacun sa balle : 1v1, 2v2 et 3v3 avec autant de clients distincts que de joueurs, une balle différente chacun, et un spectateur arrivé en cours de route.
// Safari ne recopie une toile qu'à la fin de l'image : on reproduit ici ce comportement, que Chrome n'a pas, pour voir ce que voit un iPhone.
import assert from 'node:assert/strict'; import postgres from 'postgres'; import { chromium, log, player, sleep, uniq } from './e2e-lib.mjs';
const MODES = (process.env.MODES ?? 'duel,duo,trio').split(','), OLD = !!process.env.OLD, BALLS = ['couronne', 'glacier', 'citron', 'lagon', 'coquille', 'atlas'], port = new URL(process.env.URL).port;
const sql = postgres(`postgres://postgres@127.0.0.1:5544/b${port}`, { max: 1, onnotice() {} }), b = await chromium.launch(), P = [];
const late = () => {
  const put = CanvasRenderingContext2D.prototype.putImageData, draw = CanvasRenderingContext2D.prototype.drawImage, live = new WeakSet(); let todo = null; window.__tints = [];
  CanvasRenderingContext2D.prototype.putImageData = function (...a) { live.add(this.canvas); return put.apply(this, a); };
  CanvasRenderingContext2D.prototype.drawImage = function (c, ...a) {
    if (!live.has(c) || this.canvas.id !== 'fg') return draw.call(this, c, ...a);
    if (!todo) { todo = []; queueMicrotask(() => { const l = todo; todo = null; window.__tints = l.map(({ g, c, a, t }) => { g.save(); g.setTransform(t); g.beginPath(); g.arc(0, 0, a[2] / 2, 0, 7); g.clip(); draw.call(g, c, ...a); g.restore(); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let R = 0, G = 0, B = 0, n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { R += d[i]; G += d[i + 1]; B += d[i + 2]; n++; } return [R / n, G / n, B / n].map(Math.round); }); }); }
    todo.push({ g: this, c, a, t: this.getTransform() });
  };
};
/** Équipe une balle et des améliorations directement dans la base d'essai, comme une écriture ordinaire du serveur. */
const give = async (p, ball, up) => { const id = await p.state(() => __ppl.S.me.id), me = await p.state(() => __ppl.S.me.p), d = { ...me, up, balls: { ...me.balls, [ball]: { lvl: 1 } }, ball }; await sql.begin(async (tx) => { await tx`select pg_advisory_xact_lock(${LOCK})`; const n = Number((await tx`select seq from ppl.state where id = 1`)[0].seq) + 1; await tx`insert into ppl.log(seq, data) values(${n}, ${tx.json([['UPDATE users SET data=? WHERE id=?', [JSON.stringify(d), id]]])})`; await tx`update ppl.state set seq = ${n} where id = 1`; }); };
const LOCK = Number(/LOCK = ([\d_]+)/.exec((await import('node:fs')).readFileSync('src/server/edge.ts', 'utf8'))[1].replaceAll('_', ''));
const slots = (p) => p.state(() => __ppl.game.m.slots.map((s) => [s.uid, s.name, s.team, s.ball, s.lvl, s.st, s.P]));
const field = (p) => p.state(() => { const m = __ppl.game.m; return { id: m.id, round: m.round, course: m.courses[m.round], wins: m.wins, turn: m.turn && [m.turn.i, m.turn.at, m.turn.end], balls: m.balls.map((q) => [q.x, q.y, q.shots, q.pen, q.fin, !!q.place, !!q.out, q.uses]), res: m.results }; });
const seen = (p) => p.state(() => { const G = __ppl.game; return G.gh.map((g, i) => ({ v: !!g.seen, on: !G.m.balls[i].out && !G.m.balls[i].place && G.m.balls[i].fin === null, x: g.x, y: g.y, bx: G.m.balls[i].x, by: G.m.balls[i].y })); });
/** Attend le calme, puis exige le même terrain partout. */
const same = async (l, why) => {
  let a; for (let k = 0; k < 60; k++) { a = await Promise.all(l.map(field)); if (a.every((x) => JSON.stringify(x) === JSON.stringify(a[0])) && (await Promise.all(l.map((p) => p.state(() => __ppl.game.still)))).every(Boolean)) break; await sleep(100); }
  a.forEach((x, i) => assert.deepEqual(x, a[0], `${why} : ${l[i].name}`)); await sleep(250); const v = await Promise.all(l.map(seen));
  v.forEach((w, i) => w.forEach((q, k) => { if (q.on) { assert.ok(q.v, `${why} : la balle ${k} manque chez ${l[i].name}`); assert.ok(Math.hypot(q.x - q.bx, q.y - q.by) < 1, `${why} : balle ${k} décalée chez ${l[i].name}`); } })); return v[0].filter((q) => q.on).length;
};
const far = (t) => { let m = 1e9; t.forEach((a, i) => t.forEach((c, j) => { if (j > i) m = Math.min(m, Math.hypot(...a.map((x, k) => x - c[k]))); })); return m; };
const turnOf = async (l) => { for (let k = 0; k < 300; k++) { for (const p of l) if (await p.state(() => !!__ppl.game.m && (__ppl.game.canShoot() || __ppl.game.canPlace()))) return p; await sleep(80); } throw new Error('aucun tour'); };
for (let i = 0; i < 7; i++) { const p = await player(b, uniq(['Ana', 'Bob', 'Cleo', 'Devdas', 'Emma', 'Fanny', 'Oeil'][i])); await p.ctx.addInitScript(late); P.push(p); } const E = P[6]; for (const p of P) { await p.signup(); }
for (let i = 0; i < 6; i++) { await give(P[i], BALLS[i], { pow: i * 3, pre: 15 - i * 3 }); } for (const p of P.slice(0, 6)) { await p.page.reload(); await p.wait(() => !!__ppl.S.me && __ppl.net.up); } for (let i = 0; i < 6; i++) assert.equal(await P[i].state(() => __ppl.S.me.p.ball), BALLS[i]);
await P[0].state((c) => __ppl.net.ask('addFriend', { code: c }), await E.state(() => __ppl.S.me.code)); await E.state((u) => __ppl.net.ask('answer', { uid: u, ok: true }), await P[0].state(() => __ppl.S.me.id)); log('sept clients, six balles différentes');
for (const mode of MODES) {
  const n = { duel: 2, duo: 4, trio: 6 }[mode], L = P.slice(0, n), A = L[0], code = await A.state((mode) => __ppl.net.ask('create', { mode, course: 'pre' }).then((r) => r.code), mode);
  for (const p of L.slice(1)) { const r = await p.state((c) => __ppl.net.ask('join', { code: c }), code); assert.ok(!r.error, r.error); await p.state(() => __ppl.net.ask('ready', { on: true })); } await sleep(300); const s0 = await A.state(() => __ppl.net.ask('start')); assert.ok(!s0.error, s0.error);
  await Promise.all(L.map((p) => p.wait(() => !!__ppl.game.m))); await Promise.all(L.map((p) => p.ready())); const S = await slots(A); for (const p of L) assert.deepEqual(await slots(p), S, 'mêmes joueurs');
  for (let i = 0; i < n; i++) { const id = await P[i].state(() => __ppl.S.me.id), s = S.find((q) => q[0] === id); assert.equal(s[3], BALLS[i], 'sa propre balle'); } assert.equal(new Set(S.map((s) => JSON.stringify(s[5]))).size, n, 'ses propres caractéristiques');
  // Chacun joue un petit coup : une balle posée ne disparaît plus, sur aucun écran.
  let all = [...L]; for (let k = 0; k < n; k++) {
    const p = await turnOf(L); if (k === n - 1) { // le spectateur arrive pendant que le dernier place sa balle
      await p.zone(0.8, 0.3); const r = await E.state((u) => __ppl.net.ask('watch', { uid: u }), await A.state(() => __ppl.S.me.id)); assert.ok(!r.error, r.error); await E.wait(() => !!__ppl.game.m); all = [...L, E]; assert.deepEqual(await slots(E), S); if (!OLD) { const i = await p.state(() => __ppl.game.me); await E.wait((i) => __ppl.game.gh[i].seen, i, 6000); const q = (g) => g.state((i) => { const b = __ppl.game.m.balls[i]; return [b.x, b.y]; }, i); assert.deepEqual(await q(E), await q(p), 'placement vu par le spectateur'); }
    }
    await p.drag([40, -60, 15, -35, 60, -10][k], -70 - 22 * k); await p.wait((i) => __ppl.game.m.turn.i !== __ppl.game.me, null, 15000); assert.equal(await same(all, `${mode}, tir ${k + 1}`), k + 1, 'toutes les balles jouées sont là');
  }
  await sleep(300); for (const p of all) { const t = await p.state(() => __tints), d = far(t); await p.shot(`${mode}-${p.name.slice(0, 3)}`); if (OLD) log(p.name, 'écart de couleur', Math.round(d), JSON.stringify(t)); else { assert.equal(t.length, n); assert.ok(d > 12, `${mode} : deux balles identiques chez ${p.name} ${JSON.stringify(t)}`); } } if (OLD) break; log(mode, 'mêmes balles, mêmes places partout');
  const lab = await A.state(() => { const G = __ppl.game, g = document.createElement('canvas').getContext('2d'); g.font = '800 9.500px Nunito Variable, sans-serif'; return G.gh.map((q, i) => { const w = g.measureText(G.m.slots[i].name).width / 2; return q.lab && [q.x + q.lab.x - w, q.y + q.lab.y - 5, q.x + q.lab.x + w, q.y + q.lab.y + 4]; }).filter(Boolean); }); assert.equal(lab.length, n); lab.forEach((p, i) => lab.forEach((q, j) => { if (j > i) assert.ok(p[0] >= q[2] || q[0] >= p[2] || p[1] >= q[3] || q[1] >= p[3], 'pseudos séparés'); }));
  // Chat : tout le monde lit, le chronomètre ne bouge pas.
  const end = await A.state(() => __ppl.game.m.turn.end); await E.a('chat'); await E.page.fill('#tki', 'Allez Ana !'); await E.tap('#talk .snd'); for (const p of L) { await p.page.waitForSelector('#peeks .hd p'); assert.equal(await p.page.textContent('#peeks .hd p'), 'Allez Ana !'); } await E.page.waitForSelector('#peeks .hd p'); await A.shot(`${mode}-apercu`); await L[1].state(() => __ppl.net.ask('talk', { txt: 'Bien vu <b>x</b>' })); await E.wait(() => document.querySelectorAll('#talk .mg').length === 2); assert.equal(await E.page.locator('#talk .mg span b').count(), 0); await E.shot(`${mode}-chat`); assert.equal(await A.state(() => __ppl.game.m.turn.end), end, 'le chronomètre continue'); await E.a('tkclose');
  // Coupure d'un joueur, page rechargée d'un autre et du spectateur : tout revient à l'identique, chat compris.
  await L[1].state(() => __ppl.net.ws.close()); await A.page.reload(); await E.page.reload(); for (const p of [L[1], A, E]) await p.wait(() => __ppl.net?.up && !!__ppl.game.m, null, 20000); await same(all, `${mode}, après coupures`); for (const p of all) assert.deepEqual(await slots(p), S); await A.a('chat'); await A.wait(() => document.querySelectorAll('#talk .mg').length === 2); await A.a('tkclose');
  // Jusqu'à la manche suivante, sur tous les écrans.
  const t0 = Date.now(); while (!(await A.state(() => __ppl.game.m.round === 1 && __ppl.game.m.phase === 'play'))) { assert.ok(Date.now() - t0 < 300000, 'manche trop longue'); for (const p of L) await p.playTurn(4); await sleep(100); }
  for (const p of all) await p.wait(() => __ppl.game.m.round === 1 && __ppl.game.m.phase === 'play', null, 15000); await same(all, `${mode}, deuxième manche`); for (const p of all) assert.deepEqual(await slots(p), S, 'même balle à la manche suivante'); const q = await turnOf(L); await q.drag(20, -90); await sleep(1500); await same(all, `${mode}, tir de la deuxième manche`); log(mode, 'manche suivante synchronisée');
  await Promise.all(L.map((p) => p.playMatch(480000))); await E.wait(() => !!document.querySelector('.board')); await E.a('unwatch'); await E.wait(() => !__ppl.game.m); for (const p of L) { await p.state(() => __ppl.net.ask('leave')); await p.page.reload(); await p.wait(() => !!__ppl.S.me && __ppl.net.up && !__ppl.game.m); } log(mode, 'partie entière');
}
for (const p of P) { assert.equal(await p.state(() => window.__desync ?? 0), 0); assert.deepEqual(p.errors.filter((e) => !/interrompue|willReadFrequently|vibrate/.test(e)), []); } await sql.end(); await b.close(); log('à chacun sa balle : ok');
