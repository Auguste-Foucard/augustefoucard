// Tie-break joué par de vrais comptes : une manche chacun, puis une épreuve tirée par le serveur, en 1v1 et en 2v2.
import assert from 'node:assert/strict'; import { chromium, player, sleep, uniq, log } from './e2e-lib.mjs'; import { course } from '../src/shared/courses.ts';
const b = await chromium.launch();
const match = async (mode, n, tag) => {
  const P = []; for (let k = 0; k < n; k++) P.push(await player(b, uniq(tag + k))); const [A, ...R] = P; await A.signup(); await A.state((mode) => __ppl.net.ask('create', { mode, bo: 1 }), mode); await A.wait(() => !!__ppl.S.room); const code = await A.state(() => __ppl.S.room.code);
  for (const q of R) { await q.signup('#s=' + code); await sleep(400); if (!(await q.state(() => !!__ppl.S.room))) await q.state((c) => __ppl.net.ask('join', { code: c }), code); await q.wait(() => !!__ppl.S.room); await q.state(() => __ppl.net.ask('ready', { on: true })); }
  await sleep(400); await A.state(() => __ppl.net.ask('start')); await Promise.all(P.map((p) => p.wait(() => !!__ppl.game.m))); await Promise.all(P.map((p) => p.ready()));
  const team = await Promise.all(P.map((p) => p.state(() => __ppl.game.m.slots[__ppl.game.me].team))); let shown = 0, extra = 0; const t = Date.now();
  while (Date.now() - t < 420000) {
    const s = await A.state(() => { const m = __ppl.game.m; return { r: m.round, tb: !!m.tb && m.round === m.results.filter((x) => !x.tie).length, sd: m.sd ?? 0, end: m.phase === 'done' && !!document.querySelector('.board h1'), c: m.courses[m.round], cap: document.querySelector('#band')?.textContent, res: m.tie ?? m.results.find((x) => x.tie) ?? null, courses: m.courses.length, win: m.winner }; });
    if (s.end) { if (!s.res) { log(tag, 'pas de tie-break cette fois'); break; } const c = course(s.res.course); log(tag, 'verdict', s.res.course, JSON.stringify(s.res.order.map((o) => [o.t !== null, o.shots, Math.round(o.d)])), 'décisif', s.res.sd ?? 0); assert.equal(s.courses, 3); const most = Math.max(...s.res.order.map((o) => o.shots)); assert.ok(s.res.order.every((o) => o.shots === most || (mode === 'duo' && o.t !== null)), 'même nombre de tirs'); assert.ok(most <= c.tie.shots); assert.equal(s.res.win, s.win); shown = 2; break; }
    if (s.tb && !shown) { shown = 1; log(tag, 'tie-break', s.c, '|', s.cap); await sleep(500); await A.shot(`${tag}-debut`); } if (s.sd > extra) { extra = s.sd; log(tag, 'tir décisif', s.cap); await A.shot(`${tag}-decisif`); }
    if (s.res && shown === 1 && await A.state(() => !!document.querySelector('.board.tb'))) { shown = 3; await sleep(500); await A.shot(`${tag}-verdict`); }
    // Première manche pour l'équipe 0, deuxième pour l'autre ; ensuite tout le monde joue vraiment.
    for (const [k, p] of P.entries()) if (s.tb || s.r % 2 === team[k]) await p.playTurn(3); else await p.nudge(); await sleep(90);
  }
  for (const p of P) { assert.deepEqual(p.errors, []); assert.equal(await p.state(() => window.__desync ?? 0), 0); await p.ctx.close(); } return shown;
};
const res = await Promise.allSettled([match('duel', 2, 'x'), match('duel', 2, 'y'), match('duo', 4, 'z')]); await b.close(); for (const r of res) { if (r.reason) console.log(r.reason); assert.ok(!r.reason); } assert.ok(res.some((r) => r.value > 1), 'au moins un tie-break'); log('tie-breaks ok');
