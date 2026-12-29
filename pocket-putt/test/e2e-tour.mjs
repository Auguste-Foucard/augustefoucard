// Tournoi complet (8 joueurs) jusqu'au résultat final.
import assert from 'node:assert/strict'; import { chromium, log, player, sleep, uniq } from './e2e-lib.mjs';
const b = await chromium.launch(), A = await player(b, uniq('Tom')); await A.signup(); await A.a('sheet:tour'); assert.equal(await A.page.locator('[data-a^="so:lvl"]').count(), 0); await sleep(350); await A.shot('10-tournoi-reglages'); await A.a('go');
let won = 0; for (let r = 0; r < 3; r++) {
  await A.wait(() => __ppl.game.m && __ppl.game.m.phase !== 'done', null, 40000); await A.playMatch(); await sleep(400); if (r === 0) await A.shot('11-fin-match'); const v = await A.state(() => document.querySelector('.board h1').textContent); log('tour', r + 1, v); await A.a('toroom'); await sleep(300); await A.shot('12-tableau-' + r); if (v !== 'Victoire !') break; won++;
}
await A.wait(() => __ppl.S.room.tour.done, null, 60000); const t = await A.state(() => __ppl.S.room.tour); assert.equal(t.stages.length, 3); assert.ok(t.stages.flat().every((p) => p.win >= 0 && p.score)); assert.equal(await A.state(() => __ppl.S.me.p.tot.tours), 1); assert.equal(await A.state(() => __ppl.S.me.p.tot.tourWins), won === 3 ? 1 : 0);
const lt = await A.state(() => __ppl.S.me.ladders.tour); assert.equal(lt.w, won); assert.equal(lt.l, won === 3 ? 0 : 1); assert.ok(lt.rating !== 1000 && lt.peak >= lt.rating); log('Elo tournoi', lt.rating); await sleep(300); await A.shot('13-prix'); assert.deepEqual(A.errors, []); log('tournoi terminé, matchs gagnés :', won); await b.close();
