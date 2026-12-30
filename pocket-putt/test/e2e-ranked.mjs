// Match classé entre deux joueurs (dont un sur ordinateur), Elo, puis abandon.
import assert from 'node:assert/strict'; import { chromium, log, player, sleep, uniq } from './e2e-lib.mjs';
const b = await chromium.launch(), A = await player(b, uniq('Lea')), B = await player(b, uniq('Max'), { desktop: true }); await Promise.all([A.signup(), B.signup()]); await B.shot('20-ordi');
await A.a('jouer'); await A.wait(() => !!__ppl.S.queue); await A.shot('21-recherche'); await B.a('jouer');
await A.wait(() => __ppl.game.m?.kind === 'ranked'); await Promise.all([A.ready(), B.ready()]); await B.until(A); await B.drag(200, -500, () => B.shot('22-ordi-visee')); await Promise.all([A.playMatch(), B.playMatch()]);
const r = await Promise.all([A, B].map((p) => p.state(() => __ppl.S.me.rank))); assert.equal(r[0].rating + r[1].rating, 2000); assert.equal(Math.abs(r[0].rating - 1000), 30); log('Elo', r[0].rating, r[1].rating);
await A.a('menu'); await B.a('menu'); await A.a('tab:comp'); await A.wait(() => __ppl.S.rows?.length >= 2); await A.shot('23-classement'); await A.a('tab:profile'); await A.wait(() => __ppl.S.prof?.hist.length === 1); await sleep(200); await A.shot('24-profil');
await A.a('tab:play'); await Promise.all([A.a('jouer'), B.a('jouer')]); await A.wait(() => __ppl.game.m?.phase !== 'done' && __ppl.game.m?.kind === 'ranked'); await Promise.all([A.ready(), B.ready()]); const b0 = await B.state(() => __ppl.S.me.rank.rating); await A.a('pause'); await A.a('askquit'); await A.a('quit'); await B.playMatch(); assert.ok((await B.state(() => __ppl.S.me.rank.rating)) > b0, 'abandon = victoire pour l’autre'); assert.equal(await A.state(() => __ppl.S.me.p.tot.quits), 1); log('abandon géré');
assert.deepEqual([...A.errors, ...B.errors], []); await b.close();
