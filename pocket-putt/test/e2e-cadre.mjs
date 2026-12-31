// Le cadre de prestige est le même partout : barre du haut, accueil et profil. Rien ne déborde.
import assert from 'node:assert/strict';
import { chromium, log, player, sleep, uniq } from './e2e-lib.mjs';
const b = await chromium.launch(), A = await player(b, uniq('Cad')); await A.signup(); const set = (n) => A.state((n) => { __ppl.S.me.p.pres = n; }, n);
for (const [w, h] of [[320, 568], [390, 844], [430, 932]]) for (const n of [0, 1, 6, 8, 11, 13]) {
  await A.page.setViewportSize({ width: w, height: h }); await set(n); await A.a('tab:coll'); await sleep(150); assert.equal(await A.page.locator('.pic .pfr').count(), n ? 2 : 0); if (n !== 1) await A.shot(`sous-${w}-${n}`);
  const r = await A.state(() => { const q = (s) => document.querySelector(s).getBoundingClientRect(), p = document.querySelector('.pic .pfr') ? q('.pic .pfr:last-of-type') : q('.pic .av'); return { l: p.left, t: p.top, r: p.right, back: q('.back').right, wal: q('.wal').left, end: q('.wal').right, w: innerWidth, sw: document.documentElement.scrollWidth }; }); log(w, n, JSON.stringify(r)); assert.ok(r.end <= r.w && r.sw <= r.w);
  await A.a('tab:play'); await sleep(150); assert.equal(await A.page.locator('.pan.me .pfr').count(), n ? 2 : 0); if (n !== 1) await A.shot(`accueil-${w}-${n}`);
}
await set(3); await A.a('tab:profile'); await sleep(400); await A.shot('profil'); assert.deepEqual(A.errors, []); await b.close(); log('fin cadre');
