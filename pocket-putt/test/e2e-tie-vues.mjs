// Les cinq épreuves et le tir décisif à l'écran : le vrai moteur, joué ici, dont chaque message est donné à la page.
import assert from 'node:assert/strict'; import { chromium, player, sleep, uniq, log, tailles } from './e2e-lib.mjs'; import { course, TIES } from '../src/shared/courses.ts'; import { newMatch, Runner } from '../src/shared/match.ts'; import { STANDARD } from '../src/shared/data.ts';
const b = await chromium.launch();
const scene = async (kind, mode, force) => {
  const A = await player(b, uniq('Tia')); await A.signup(); const id = TIES[kind].on[Math.floor(Math.random() * TIES[kind].on.length)], per = { duel: 1, ffa: 1, duo: 2, trio: 3 }[mode], n = { duel: 2, ffa: 4, duo: 4, trio: 6 }[mode], me = await A.state(() => __ppl.S.me.id), gap = (await A.state(() => __ppl.net.now())) - Date.now(), now = () => Date.now() + gap;
  const slots = Array.from({ length: n }, (_, i) => ({ uid: i ? null : me, name: ['Tia', 'Anatole', 'Bérénice', 'Côme', 'Diane', 'Émile'][i], avatar: 'balle', ball: ['atlas', 'pixel'][i % 2], lvl: 3, pl: 4, team: Math.floor(i / per), P: STANDARD, powers: ['impulsion', 'bouclier'], ...(i ? { bot: { diff: 3, profile: 1, r: 1500 } } : { relay: true }) })), T = Math.max(...slots.map((s) => s.team)) + 1;
  const m = newMatch({ mort: true, id: 'vue' + kind + mode, room: 'r', mode, kind: 'friendly', std: true, bo: 2, slots, courses: ['croix', 'chenes', id] }); m.results = [0, 1].map((k) => ({ course: m.courses[k], order: slots.map((_, s) => ({ s, t: null, pts: 0, shots: 3, pen: 0 })), teams: Array(T).fill(3), win: k }));
  const q = [], r = new Runner(m, Math.random, (e) => { const x = structuredClone(e); if (x.m) { x.m.wins = m.wins; x.m.tb = [0, 1]; } q.push(x); }); r.startRound(now(), 2); m.wins = Array.from({ length: T }, (_, k) => (k < 2 ? 1 : 0)); m.tb = [0, 1]; m.first = 0; m.turn.i = r.order()[0]; q[0].m = structuredClone(m); let deb = 0, ex = 0, forced = !force; const tag = `${kind}-${mode}`, t = Date.now();
  while (Date.now() - t < 200000) {
    while (q.length) { const e = q.shift(); await A.state((e) => __ppl.net.on(e), e); if (e.t === 'extra') { ex++; await A.wait(() => __ppl.game.m.sd > 0); await sleep(500); await A.shot(tag + '-decisif'); } }
    // Égalité provoquée : juste avant le verdict, chacun a rentré sa balle dans le même nombre de tirs.
    if (!forced && m.turn.i < 0) { forced = true; for (const [i, x] of m.balls.entries()) if (m.tb.includes(m.slots[i].team)) { x.fin = x.rest; x.shots = 2; [x.x, x.y] = course(id).hole; } }
    if (m.phase === 'play' && !deb) { deb = 1; await sleep(700); await A.shot(tag + '-debut'); log(tag, id, await A.state(() => document.querySelector('#band').textContent)); if (mode !== 'trio') await tailles(A); await A.page.setViewportSize({ width: 390, height: 664 }); }
    const T0 = now(); let g = Date.now(); r.work(() => Date.now() - g > 30, T0); r.advance(T0);
    if (m.winner >= 0 && !q.length) { await A.page.waitForSelector('.board.tb', { timeout: 9000 }); await sleep(500); await A.shot(tag + '-verdict'); log(tag, 'fin', m.tie.sd ?? 0, (await A.state(() => document.querySelector('.board.tb').innerText)).replace(/\s+/g, ' ')); break; } await sleep(40);
  }
  assert.ok(m.winner >= 0); if (force) assert.ok(ex > 0); assert.deepEqual(A.errors, []); await A.ctx.close();
};
const todo = [['express', 'duel'], ['double', 'duel', true], ['tech', 'ffa', true], ['long', 'duo'], ['maitre', 'duel'], ['double', 'trio']], bad = [];
await Promise.all([0, 1, 2].map(async () => { for (let x = todo.shift(); x; x = todo.shift()) await scene(...x).catch((e) => bad.push(e)); })); await b.close(); for (const e of bad) console.log(e); assert.equal(bad.length, 0); log('vues ok');
