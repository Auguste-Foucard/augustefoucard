// Musique : celle du menu, puis un des deux morceaux en partie, l'autre à la partie suivante, et retour au menu.
import assert from 'node:assert/strict';
import { chromium, log, player, sleep, uniq } from './e2e-lib.mjs';
const b = await chromium.launch(), A = await player(b, uniq('Zik')); await A.signup(); await A.page.touchscreen.tap(195, 8);
const P = () => A.state(() => __ppl.playing()); await A.wait(() => { const p = __ppl.playing(); return p.track === 'base' && p.on; }); log('menu', JSON.stringify(await P()));
const got = [], heard = []; for (let i = 0; i < 2; i++) {
  await A.a('settings'); await A.a('tuto'); await A.wait(() => __ppl.playing().tune >= 0); await sleep(1500); const p = await P(); assert.equal(p.track, 'jeu'); assert.equal(p.on, false, 'la musique du menu se tait'); got.push(p.tune); log('partie', JSON.stringify(p));
  await A.a('tutoend'); await A.wait(() => { const p = __ppl.playing(); return p.track === 'base' && p.on && p.tune === -1; }); log('retour au menu');
}
assert.deepEqual([...got].sort(), [0, 1], 'les deux alternent'); assert.deepEqual(A.errors, []); await b.close(); log('fin musique');
