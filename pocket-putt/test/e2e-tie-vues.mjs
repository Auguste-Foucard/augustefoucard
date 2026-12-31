// Le tie-break à l'écran, sur chacun de ses terrains : le vrai moteur, joué ici, dont chaque message est donné à la page.
import assert from 'node:assert/strict'; import { chromium, player, sleep, uniq, log, tailles } from './e2e-lib.mjs'; import { course, TARGETS } from '../src/shared/courses.ts'; import { newMatch, Runner, scored } from '../src/shared/match.ts'; import { STANDARD } from '../src/shared/data.ts';
const b = await chromium.launch();
const scene = async (A, id, mode, full) => {
   const per = { duel: 1, ffa: 1, duo: 2, trio: 3 }[mode], n = { duel: 2, ffa: 4, duo: 4, trio: 6 }[mode], me = await A.state(() => __ppl.S.me.id), gap = (await A.state(() => __ppl.net.now())) - Date.now(), now = () => Date.now() + gap;
  const slots = Array.from({ length: n }, (_, i) => ({ uid: i ? null : me, name: ['Tia', 'Anatole', 'Bérénice', 'Côme', 'Diane', 'Émile'][i], avatar: 'balle', ball: ['atlas', 'pixel'][i % 2], lvl: 3, pl: 4, team: Math.floor(i / per), P: STANDARD, powers: ['impulsion', 'bouclier'], ...(i ? { bot: { diff: 3, profile: 1, r: 1500 } } : { relay: true }) })), T = Math.max(...slots.map((s) => s.team)) + 1;
  const m = newMatch({ mort: true, id: 'vue' + id + mode, room: 'r', mode, kind: 'friendly', std: true, bo: 2, slots, courses: ['croix', 'chenes', id] }); m.results = [0, 1].map((k) => ({ course: m.courses[k], order: slots.map((_, s) => ({ s, t: null, pts: 0, shots: 3, pen: 0 })), teams: Array(T).fill(3), win: k }));
  const q = [], r = new Runner(m, Math.random, (e) => { const x = structuredClone(e); if (x.m) { x.m.wins = m.wins; x.m.tb = [0, 1]; } q.push(x); }); r.startRound(now(), 2); m.wins = Array.from({ length: T }, (_, k) => (k < 2 ? 1 : 0)); m.tb = [0, 1]; m.first = 0; m.turn.i = r.order()[0]; q[0].m = structuredClone(m); let deb = 0; const seen = {}, tag = `${id}-${mode}`, t = Date.now();
  while (Date.now() - t < 200000) {
    while (q.length) { const e = q.shift(); await A.state((e) => __ppl.net.on(e), e); }
    if (m.phase === 'play' && !deb) { deb = 1; await sleep(700); await A.shot(tag + '-debut'); log(tag, id, await A.state(() => document.querySelector('#band').textContent)); if (mode !== 'trio') await tailles(A); await A.page.setViewportSize({ width: 390, height: 664 }); if (!full) break; }
    // Distances cachées tant que personne n'est sur la cible, montrées dès que quelqu'un y est.
    if (full && deb && m.phase === 'play' && m.balls.some((b) => b.prev)) { const on = m.turn.i < 0 || m.balls.some((b) => scored(course(id), b)), z = await A.state(() => { const G = __ppl.game; return G.still ? G.m.balls.map((_, i) => G.gauged(i)) : null; }); if (z) { assert.equal(z.some(Boolean), on, tag + ' : distances ' + (on ? 'absentes' : 'visibles trop tôt')); const w = on ? 'mesure' : 'sans'; if (!seen[w]) { seen[w] = 1; await A.shot(tag + '-' + w); } } }
    const T0 = now(); let g = Date.now(); r.work(() => Date.now() - g > 30, T0); r.advance(T0);
    if (m.winner >= 0 && !q.length) { await A.page.waitForSelector('.board.tb', { timeout: 9000 }); await sleep(500); await A.shot(tag + '-verdict'); log(tag, 'fin', m.tie.sd ?? 0, (await A.state(() => document.querySelector('.board.tb').innerText)).replace(/\s+/g, ' ')); break; } await sleep(40);
  }
  if (full) { log(tag, 'vu', Object.keys(seen).join('+')); assert.ok(m.winner >= 0); assert.ok(m.tie.order.every((o) => o.shots === m.tie.order[0].shots), 'même nombre de tirs'); } assert.deepEqual(A.errors, []);
};
const todo = [...TARGETS.map((id) => [id, 'duel']), ['cible9', 'duel', true], ['cible11', 'ffa', true], ['cible10', 'duo', true], ['cible7', 'trio', true], ['cible20', 'duel', true], ['cible19', 'duel', true], ['cible24', 'duo', true]], bad = [];
await Promise.all([0, 1, 2].map(async () => { const A = await player(b, uniq('Tia')); await A.signup(); for (let x = todo.shift(); x; x = todo.shift()) await scene(A, ...x).catch((e) => bad.push(e)); })); await b.close(); for (const e of bad) console.log(e); assert.equal(bad.length, 0); log('vues ok');
