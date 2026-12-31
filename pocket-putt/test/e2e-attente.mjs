// L'écran de recherche tient sur toutes les tailles : la croix ne recouvre rien.
import assert from 'node:assert/strict';
import { chromium, log, player, sleep, uniq } from './e2e-lib.mjs';
const b = await chromium.launch(), A = await player(b, uniq('Att')); await A.signup();
for (const [mode, act] of [['duel', 'jouer'], ['trio', 'team:trio'], ['tour', '']]) {
  if (mode === 'tour') { await A.state(() => __ppl.net.ask('create', { mode: 'tour', size: 8 })); await A.wait(() => __ppl.S.room?.mode === 'tour'); await A.a('start'); } else { await A.a(act); if (mode === 'trio') await A.a('start'); }
  await A.page.waitForSelector('.hunt .xq'); await A.wait(() => !!__ppl.S.queue);
  for (const [w, h] of [[320, 568], [375, 667], [390, 664], [430, 932], [844, 390], [820, 1180]]) { await A.page.setViewportSize({ width: w, height: h }); await sleep(120); const r = await A.state(() => { const x = document.querySelector('.xq .i').getBoundingClientRect(), l = [...document.querySelectorAll('.hunt h1,.hunt #qn,.hunt .hs,.hunt p')].map((e) => e.getBoundingClientRect()); return { top: Math.min(...l.map((q) => q.top)), bas: Math.max(...l.map((q) => q.bottom)), x: x.top, w: document.querySelector('.hunt h1').scrollWidth - innerWidth }; }); log(mode, w, h, JSON.stringify(r)); await A.shot(`at-${mode}-${w}x${h}`); { assert.ok(r.bas <= r.x, 'la croix ne recouvre rien'); assert.ok(r.top >= 0 && r.w <= 0); } }
  await A.page.setViewportSize({ width: 390, height: 844 }); await A.a('unseek'); await A.wait(() => !document.querySelector('.hunt') && !__ppl.S.queue); if (await A.state(() => !!__ppl.S.room)) await A.state(() => __ppl.net.ask('leave')); await sleep(300);
}
assert.deepEqual(A.errors, []); await b.close(); log('fin attente');
