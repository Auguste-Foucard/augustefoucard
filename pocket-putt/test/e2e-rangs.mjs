// Les sept rangs au-dessus de 2 300 points : accueil, classement et salon, sur petit téléphone, téléphone, paysage et tablette. Rien ne déborde, rien ne se recouvre.
import assert from 'node:assert/strict'; import { chromium, log, player, sleep, uniq } from './e2e-lib.mjs'; import * as pr from '../src/shared/progress.ts';
const b = await chromium.launch(), A = await player(b, uniq('Ann')); await A.signup();
const at = (r) => A.state((r) => { const S = __ppl.S; __ppl.net.on({ ...S.me, t: 'me', rank: { ...S.me.rank, rating: r, peak: r, streak: r > 5000 ? 12 : 0 } }); }, r);
for (const [w, h] of [[320, 568], [390, 844], [844, 390], [820, 1180]]) {
  await A.page.setViewportSize({ width: w, height: h });
  for (const r of pr.TIERS.slice(7)) {
    await at(r); await sleep(250); const t = pr.tierOf(r), q = await A.state(() => { const R = (e) => { const x = e.getBoundingClientRect(); return [x.left, x.top, x.right, x.bottom]; }, B = document.querySelector('.home .gobtn'); return { cls: B.className, b: R(B), i: R(B.querySelector('i')), s: R(B.querySelector('span')), gc: B.querySelector('.gc') && R(B.querySelector('.gc')), txt: [...document.querySelectorAll('.home .disc b')].map(R), wide: document.documentElement.scrollWidth <= innerWidth, carte: R(document.querySelector('.pan.me .cr'))[2] <= R(document.querySelector('.pan.me'))[2] - 2, coin: (() => { const e = document.querySelector('.stk.ge'), g = document.createRange(); if (!e?.offsetWidth) return true; g.selectNodeContents(e.querySelector('b')); return R(g)[0] >= R(e)[0] + 1 && R(g)[2] <= R(e)[2] - 1; })(), n: B.querySelector('b').textContent.replace(/\D/g, ''), hit: document.elementFromPoint((R(B)[0] + R(B)[2]) / 2, R(B)[1] + 4)?.closest('.gobtn') === B }; });
    assert.ok(q.cls.includes('g' + t) && q.wide && q.carte && q.coin && q.hit && q.n === String(r), JSON.stringify(q)); assert.ok(q.i[0] >= q.b[0] && q.s[2] <= q.b[2] && q.i[2] <= q.s[0] + 2, `texte dans le bouton ${w} ${r} ${JSON.stringify(q)}`); assert.equal(!!q.gc, t > 7);
    if (q.gc) for (const x of q.txt) assert.ok(x[3] <= q.gc[1] + 3 || x[1] >= q.gc[3] || x[2] <= q.gc[0] || x[0] >= q.gc[2], `cimier sur un texte ${w} ${r}`);
    if (w !== 820 || r === 10000) await A.shot(`${w}-${r}`);
  }
}
await A.page.setViewportSize({ width: 320, height: 568 }); await at(9200); await A.a('tab:comp'); assert.ok(await A.page.waitForSelector('.myr .val', { timeout: 8000 })); await sleep(600); await A.shot('classement-320'); assert.ok(await A.state(() => document.documentElement.scrollWidth <= innerWidth));
assert.deepEqual(A.errors, []); await b.close(); log('fini');
