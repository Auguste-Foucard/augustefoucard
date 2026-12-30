/**
 * Fidélité en multijoueur. Chaque client note ce qu'il DESSINE vraiment : la balle de chaque joueur, son aura, sa traînée, son orientation, et chaque finition
 * (balle, joueur, durée réellement montrée). On compare ensuite les écrans entre eux. MODE = duel, duo ou trio.
 */
import assert from 'node:assert/strict'; import postgres from 'postgres'; import { chromium, log, player, sleep, uniq } from './e2e-lib.mjs';
import { BALL, BALLS, ballOf, statsOf, params } from '../src/shared/data.ts';
const LAST = JSON.parse(/LAST = (\[.*?\])/.exec((await import('node:fs')).readFileSync('src/client/finish.ts', 'utf8'))[1]), lasts = (b) => (b.skin ? 0.9 : LAST[b.rar]);
const MODE = process.env.MODE ?? 'duel', N = { duel: 2, duo: 4, trio: 6 }[MODE], H = Math.min(N, Number(process.env.HUMANS ?? N)), IDS = ['roi', 'sphinx', 'miroir', 'arbre', 'forge', 'carillon'], VISE = 'leviathan';
const b = await chromium.launch(), P = await Promise.all([...Array(H + 1)].map((_, i) => player(b, uniq(['Ana', 'Bob', 'Cle', 'Dan', 'Eva', 'Fil', 'Gus'][i])))), W = P[H], J = P.slice(0, H); await Promise.all(P.map((p) => p.signup()));
const sql = postgres(`postgres://postgres@127.0.0.1:5544/b${new URL(process.env.URL).port}`, { max: 1, onnotice() {} }), LOCK = Number(/LOCK = ([\d_]+)/.exec((await import('node:fs')).readFileSync('src/server/edge.ts', 'utf8'))[1].replaceAll('_', ''));
const give = async (p, ball, up) => { const id = await p.state(() => __ppl.S.me.id), me = await p.state(() => __ppl.S.me.p), d = { ...me, up, balls: { ...me.balls, [ball]: { lvl: 1 } }, ball }; await sql.begin(async (tx) => { await tx`select pg_advisory_xact_lock(${LOCK})`; const n = Number((await tx`select seq from ppl.state where id = 1`)[0].seq) + 1; await tx`insert into ppl.log(seq, data) values(${n}, ${tx.json([['UPDATE users SET data=? WHERE id=?', [JSON.stringify(d), id]]])})`; await tx`update ppl.state set seq = ${n} where id = 1` }); };
/** Espions posés sur le vrai rendu. */
const spy = (p) => p.state(() => {
  const G = __ppl.game, L = (window.__fin = []), hole = G.hole.bind(G); let cur = null;
  G.hole = (e, i, late) => { const n = G.fins.length; hole(e, i, late); if (G.fins.length > n) { const s = e.b ?? i, f = G.fins.at(-1); L.push({ m: G.m.id, r: G.m.round, s, id: f.id, seed: f.s, x: f.x, y: f.y, late: late ?? 0, from: performance.now(), last: 0, n: 0, f, over: false }); } };
  const tick = () => { for (const o of L) if (G.fins.includes(o.f)) { o.last = performance.now(); o.n++; if (document.querySelector('.board')) o.over = true; } else o.gone ??= performance.now(); requestAnimationFrame(tick); }; tick();
});
const fins = (p) => p.state(() => __fin.map(({ f, ...o }) => ({ ...o, ms: Math.round((o.gone ?? o.last) - o.from) /* image où elle a disparu : une machine lente n'affiche que quelques images par seconde */ })));
const balles = (p) => p.state(() => __ppl.game.m.slots.map((s) => [s.name, s.ball, s.lvl ?? 1, JSON.stringify(Object.entries(s.P).sort())])), pos = (p) => p.state(() => __ppl.game.m.balls.map((q) => [q.x, q.y, q.shots, q.fin, !!q.out])), ecran = (p) => p.state(() => { const G = __ppl.game; return G.gh.map((g, i) => [Math.round(g.x + g.ox), Math.round(g.y + g.oy), !!g.sunk, !!G.m.balls[i].place]); });
try {
  for (let i = 0; i <= H; i++) await give(P[i], i === H ? VISE : IDS[i], { pow: i * 2, pre: 12 - i * 2 }); await Promise.all(P.map(async (p) => { await p.page.reload(); await p.wait(() => !!__ppl.S.me && __ppl.net.up); }));
  const id = (p) => p.state(() => __ppl.S.me.id); await W.state((c) => __ppl.net.ask('addFriend', { code: c }), await J[0].state(() => __ppl.S.me.code)); await J[0].state((u) => __ppl.net.ask('answer', { uid: u, ok: true }), await id(W));
  await J[0].state((mode) => __ppl.net.ask('create', { mode, course: 'pre' }), MODE); await J[0].wait(() => !!__ppl.S.room); const code = await J[0].state(() => __ppl.S.room.code);
  for (const p of J.slice(1)) { const r = await p.state((c) => __ppl.net.ask('join', { code: c }), code); assert.ok(!r.error, r.error); await p.wait(() => !!__ppl.S.room); await p.state(() => __ppl.net.ask('ready', { on: true })); } await sleep(300);
  const st = await J[0].state(() => __ppl.net.ask('start')); assert.ok(!st.error, st.error); await Promise.all(J.map((p) => p.wait(() => !!__ppl.game.m))); await Promise.all(J.map((p) => p.ready())); await Promise.all(J.map(spy));
  // chacun voit la vraie balle, le vrai niveau et les vraies statistiques de tous
  const ref = await balles(J[0]); log(ref.map((x) => x.slice(0, 2).join(':')).join('  ')); assert.equal(ref.length, N); for (const p of J) assert.deepEqual(await balles(p), ref, 'mêmes balles partout');
  for (let i = 0; i < H; i++) { const me = await J[i].state(() => { const G = __ppl.game; return [G.m.slots[G.me].ball, JSON.stringify(Object.entries(G.m.slots[G.me].P).sort())]; }); assert.equal(me[0], IDS[i], 'ma balle équipée'); assert.equal(me[1], JSON.stringify(Object.entries(params(statsOf({ pow: i * 2, pre: 12 - i * 2 }, IDS[i], 1), ballOf(IDS[i]).special)).sort()), 'mes statistiques'); }
  const human = ref.filter((x) => J.some((p) => p.name === x[0])).map((x) => x[1]); for (const x of ref) if (!J.some((p) => p.name === x[0])) assert.ok(!human.includes(x[1]), 'un adversaire virtuel ne copie pas la balle d’un joueur');
  // toucher la ligne d'un joueur, n'importe où sur son nom, ouvre son classement et ses statistiques ; la retoucher les referme
  for (const p of J.slice(0, 2)) for (let k = 0; k < 2; k++) { const row = p.page.locator('#board .sr b').nth(k); await row.tap(); await p.page.waitForSelector('#qs .mini .mt'); await sleep(350); const x = await p.page.textContent('#qs .mini'); assert.match(x, /Force/); assert.match(x, /Précision/); if (p === J[0]) await p.shot(`${MODE}-fiche${k}`); await row.tap(); await p.page.waitForSelector('#qs .mini', { state: 'detached' }); } log('fiches ouvertes depuis le tableau');
  let cut = false, seen = false, k = 0, shots = 0; const t = Date.now(), over = (p) => p.state(() => __ppl.game.m?.phase === 'done' && !!document.querySelector('.board h1'));
  while (Date.now() - t < 330000) {
    let done = 0; for (const p of J) { if (await over(p)) { done++; continue; } if (await p.playTurn()) shots++; } if (done === J.length) break; k++;
    if (!seen && shots >= 1) { seen = true; const u = await id(J[0]); let r; for (let z = 0; z < 6 && !(await W.state(() => !!__ppl.game.m)); z++) { r = await W.state((u) => __ppl.net.ask('watch', { uid: u }), u); await sleep(400); } await W.wait(() => !!__ppl.game.m); await spy(W); assert.deepEqual(await balles(W), ref, 'le spectateur voit les vraies balles'); log('spectateur arrivé'); }
    if (!cut && shots >= 3) { cut = true; const p = J[1]; await p.state(() => __ppl.net.ws.close()); await p.wait(() => !__ppl.net.up).catch(() => {}); await p.wait(() => __ppl.net.up && !!__ppl.game.m, null, 20000); await sleep(500); assert.deepEqual(await balles(p), ref, 'après reconnexion'); log('reconnexion ok'); }
    // à l'arrêt : mêmes positions affichées sur tous les écrans, personne d'invisible
    if (k % 5 === 0) { const all = [...J, ...(seen ? [W] : [])], still = (await Promise.all(all.map((p) => p.state(() => __ppl.game.still && __ppl.game.m?.phase === 'play' ? JSON.stringify(__ppl.game.m.balls.map((q) => [q.x, q.y])) : null)))); if (still.every((x) => x && x === still[0])) { await sleep(350); const again = await Promise.all(all.map((p) => p.state(() => __ppl.game.still ? JSON.stringify(__ppl.game.m.balls.map((q) => [q.x, q.y])) : null))), e = await Promise.all(all.map(ecran)); if (again.every((x) => x === still[0])) { for (const o of e.slice(1)) o.forEach((q, i) => { if (!q[3] && !e[0][i][3]) assert.ok(Math.hypot(q[0] - e[0][i][0], q[1] - e[0][i][1]) <= 3, `balle ${i} décalée ${JSON.stringify([q, e[0][i]])}`); }); if (!globalThis.shot) { globalThis.shot = 1; await Promise.all(all.map((p, i) => p.shot(`${MODE}-ecran${i}`))); } } } }
    await sleep(90);
  }
  await sleep(2500); await W.wait(() => __ppl.game.m === null || __ppl.game.m.phase === 'done', null, 15000);
  const F = await Promise.all([...J, W].map(fins)), first = F[0]; log('finitions vues par le premier joueur :', first.map((f) => `m${f.r + 1} ${f.id} ${f.ms} ms`).join(', '));
  assert.ok(first.length >= 1, 'au moins une balle rentrée');
  for (const [i, l] of F.entries()) {
    const who = i === H ? 'spectateur' : J[i].name, keys = l.map((f) => [f.r, f.s].join()); assert.equal(new Set(keys).size, keys.length, who + ' : une seule finition par balle rentrée');
    for (const f of l) { assert.equal(f.id, ref[f.s][1], who + ' : la finition de la bonne balle'); assert.ok(f.ms + f.late * 1000 >= lasts(BALL.get(f.id)) * 1000 - 130, `${who} : finition coupée, ${f.ms} ms au lieu de ${lasts(BALL.get(f.id)) * 1000}`); assert.ok(!f.over, who + ' : jamais sous l’écran de résultat'); }
    for (const f of first) { const o = l.find((g) => g.r === f.r && g.s === f.s); if (!o) { assert.ok((i === 1 || i === H), `${who} n’a pas vu ${JSON.stringify(f)}`); log(who, 'n’était pas là pour', f.id, 'manche', f.r + 1); continue; } assert.deepEqual([o.id, o.seed, o.x, o.y], [f.id, f.seed, f.x, f.y], 'même finition au même tick'); }
  }
  for (const [i, p] of P.entries()) { assert.equal(await p.state(() => window.__desync ?? 0), 0, 'désynchronisation ' + i); assert.deepEqual(p.errors.filter((e) => !/interrompue|WebSocket/.test(e)), []); } log(MODE, 'ok,', shots, 'tirs,', H, 'clients et un spectateur');
} finally { await sql.end(); await b.close(); }
