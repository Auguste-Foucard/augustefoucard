// Ligue 2v2 : alternance réelle avec les tournois, trois journées jouées pour de vrai, équipe avec un ami, prix et historique.
import assert from 'node:assert/strict'; import { chromium, log, player, sleep, uniq } from './e2e-lib.mjs';
import { ligOpen, ligTurn } from '../src/shared/ligue.ts';
const b = await chromium.launch(), A = await player(b, uniq('Ana')), B = await player(b, uniq('Bea')), T = await player(b, uniq('Tom')); await Promise.all([A.signup(), B.signup(), T.signup()]);
const until = async (open) => { const n = Date.now(); if (ligOpen(n) !== open) { log('attente', Math.round((ligTurn(n) - n) / 1000), 's'); await sleep(ligTurn(n) - n + 200); } }, disc = (p) => p.state(() => [...document.querySelectorAll('.modes .disc b')].map((x) => x.textContent)), tour = (p) => p.state(() => __ppl.S.room?.tour ?? null);
const clear = async (p) => { for (let k = 0; k < 6; k++) { await sleep(250); if (await p.page.locator('.cer').count()) await p.tap('.cer').catch(() => {}); else if (await p.page.locator('#sheet .x, .sheet .x').count()) await p.tap('.sheet .x').catch(() => {}); else break; } };
for (const p of [A, B, T]) { await p.page.waitForSelector('.home'); await clear(p); }
if (!process.env.OUVERTE) { await until(false); await sleep(9000); assert.deepEqual(await disc(A), ['2v2', '3v3', 'Autres modes']); const no = await A.state(() => __ppl.net.ask('create', { mode: 'tour', lig: true })); assert.match(no.error ?? '', /La Ligue 2v2 rouvre dans \d min/); await A.a('modes'); assert.equal(await A.page.locator('.li.md:disabled').count(), 1); await A.shot('l0-modes'); await A.a('sheet:tour'); await sleep(300); await A.shot('l0-tournoi'); assert.match(await A.page.textContent('.sheet'), /ouvre dans \d:\d\d/); await A.tap('.sheet .x'); log('fermée : refusée'); }
await until(true); await sleep(2200); await A.a('modes'); await A.shot('l1-menu'); await A.a('sheet:lig'); await sleep(300); await A.shot('l2-feuille'); log('le bouton change tout seul');
// Tom joue seul : un équipier virtuel complète.
await T.a('modes'); await T.a('sheet:lig'); await T.a('go'); await T.page.waitForSelector('.lgt'); { const t = await tour(T), me = await T.state(() => __ppl.S.me.id), E = t.entries.find((e) => e.uids.includes(me)); assert.ok(t.lig && t.entries.length === 4 && E.name.includes(' & ')); await sleep(300); await T.shot('l3-seul'); }
// Ana et Bea dans la même équipe.
await A.a('mkroom'); await A.wait(() => __ppl.S.room?.opts.lig); await sleep(200); await A.shot('l4-salon'); await B.state((c) => __ppl.net.ask('join', { code: c }), await A.state(() => __ppl.S.room.code)); await B.wait(() => !!__ppl.S.room); await B.state(() => __ppl.net.ask('ready', { on: true })); await sleep(300); await A.a('start'); await A.page.waitForSelector('.lgt'); await B.page.waitForSelector('.lgt');
const ids = await Promise.all([A, B].map((p) => p.state(() => __ppl.S.me.id))); { const t = await tour(A); assert.ok(t.entries.some((e) => ids.every((u) => e.uids.includes(u))), 'même équipe'); }
const maps = [];
for (let j = 0; j < 3; j++) {
  await A.wait((j) => __ppl.S.room.tour.stages.length === j + 1, j, 240000); await A.a('tourgo', 20000); await sleep(300); assert.equal(await A.state(() => !!__ppl.game.m), false, 'attend Bea'); await B.a('tourgo', 20000);
  for (const p of [A, B]) await p.wait(() => !!__ppl.game.m); if (!j) { await sleep(500); await A.shot('l5-intro'); assert.match(await A.page.textContent('.intro h1'), /Journée 1 sur 3/); } await Promise.all([A.ready(), B.ready()]);
  const m = await A.state(() => ({ mode: __ppl.game.m.mode, c: __ppl.game.m.courses.slice(0, 2), teams: __ppl.game.m.slots.map((s) => [s.uid, s.team]) })); assert.equal(m.mode, 'duo'); assert.equal(new Set(m.teams.filter((s) => ids.includes(s[0])).map((s) => s[1])).size, 1); assert.ok(!m.c.some((c) => maps.includes(c))); maps.push(...m.c);
  await Promise.all([A.playMatch(600000), B.playMatch(600000)]); log('journée', j + 1, await A.state(() => document.querySelector('.board h1').textContent)); assert.ok(await A.state((u) => __ppl.S.last?.deltas?.[u] !== null, ids[0]));
  await sleep(4500); for (const p of [A, B]) { await p.a('toroom', 20000); await p.page.waitForSelector('.lgt'); } await sleep(300); await A.shot('l6-journee' + (j + 1));
}
await A.wait(() => __ppl.S.room.tour.done, null, 240000); await sleep(1500); await A.shot('l7-fin'); const t = await tour(A); assert.ok(t.stages.length === 3 && t.stages.flat().every((p) => p.win >= 0));
const pr = await A.state(() => __ppl.net.ask('profile')); assert.ok(pr.tours[0].lig && pr.tours[0].place >= 1 && pr.tours[0].place <= 4); assert.equal(pr.hist.filter((h) => h.lig).length, 3); assert.ok(pr.hist.every((h) => h.deltas[ids[0]]), 'chaque match compte au classement'); assert.equal(pr.tot.tours, 0); log('place', pr.tours[0].place, 'points', pr.hist.map((h) => h.deltas[ids[0]].d).join(' '));
await clear(A); await A.a('tourmenu'); await A.page.waitForSelector('.home'); await clear(A); await A.a('tab:profile'); await sleep(500); if (await A.page.locator('[data-a="ptab:hist"]').count()) { await A.a('ptab:hist'); await sleep(300); await A.shot('l8-historique'); }
// Commencée pendant la Ligue, celle de Tom continue après sa fermeture.
await until(false); await T.a('tourgo'); await T.wait(() => !!__ppl.game.m); await T.ready(); log('continue après la fermeture');
for (const p of [A, B, T]) assert.deepEqual(p.errors, []); log('ligue ok'); await b.close();
