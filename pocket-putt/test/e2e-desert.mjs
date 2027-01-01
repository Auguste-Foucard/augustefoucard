// Les Dunes d'Arabie : l'un des deux morceaux du désert, gardé même quand le terrain change ; fondu avec les autres musiques ; réglage du joueur ; captures des six terrains.
import assert from 'node:assert/strict';
import { chromium, log, player, sleep, uniq } from './e2e-lib.mjs';
const IDS = ['a-oasis', 'a-dunes', 'a-palais', 'a-caravanes', 'a-cite', 'a-labyrinthe'], b = await chromium.launch(), A = await player(b, uniq('Sable')); await A.signup(); await A.page.touchscreen.tap(195, 8);
const P = () => A.state(() => __ppl.playing()), quitter = async () => { await A.a('pause'); await A.a('askquit'); await A.a('quit'); await A.wait(() => !__ppl.game.m); if (await A.page.locator('[data-a="tab:play"]').count()) await A.a('tab:play'); else if (await A.page.locator('[data-a="close"]').count()) await A.a('close'); await sleep(300); };
const lancer = async (id) => { await A.a('sheet:train'); await A.a('so:tm:solo'); await A.a('so:course:' + id); await sleep(200); await A.a('go'); await A.wait((id) => __ppl.game.m?.courses[0] === id && !!__ppl.game.c, id, 30000); };
for (const [i, id] of IDS.entries()) {
  await lancer(id); await A.wait(() => __ppl.playing().tune >= 2); const p = await P(), air = await A.state(() => __ppl.game.air()); assert.equal(p.track, 'desert'); assert.equal(p.tune, 2 + air, 'le morceau tiré pour cette rencontre'); await sleep(2600); await A.shot(id);
  if (!i) {
    // Manche suivante ailleurs : même morceau, sans redémarrer.
    await A.state(() => { const m = __ppl.game.m; window.__m = [...m.courses]; m.courses = [m.courses[0], 'potager']; m.round = 1; __ppl.game.show('potager'); }); await sleep(900); assert.deepEqual(await P(), p, 'la musique continue quand le décor change'); log('musique gardée', JSON.stringify(p));
    await A.state(() => { const m = __ppl.game.m; m.courses = window.__m; m.round = 0; __ppl.game.show(m.courses[0]); });
  }
  await quitter(); await A.wait(() => { const p = __ppl.playing(); return p.track === 'base' && p.tune === -1; }); log(id, 'morceau', p.tune);
}
// Un autre terrain peut aussi recevoir ce décor au tirage : la musique suit le décor de la première manche.
for (let k = 0, vu = false; !vu; k++) { assert.ok(k < 12, 'un autre décor finit par sortir'); await lancer('potager'); await A.wait(() => __ppl.playing().tune >= 0); const q = await P(), air = await A.state(() => __ppl.game.air()); assert.equal(q.track, air < 0 ? 'jeu' : 'desert'); assert.equal(q.tune < 2, air < 0); vu = air < 0; log('potager', q.track); await quitter(); }
assert.deepEqual(A.errors, []); await b.close(); log('fin desert');
