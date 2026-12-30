// Coffre gagné en fin de match : le bois reste simple, les autres tombent, et rien ne déborde, même sur un petit écran.
import assert from 'node:assert/strict'; import { chromium, log, player, sleep, uniq } from './e2e-lib.mjs';
const b = await chromium.launch(), A = await player(b, uniq('Ada')); await A.signup(); await sleep(400);
const win = (chests) => A.state((chests) => { const me = __ppl.S.me, s = (uid, name, team) => ({ uid, name, team, avatar: me.avatar ?? 'a1', ball: 'atlas', title: '', gr: 1012, lvl: 3 }); __ppl.net.on({ t: 'end', gains: { xp: 40, coins: 60, gems: 0, levels: [], ach: [], unlocks: [], chests }, sum: { mode: 'duel', kind: 'ranked', slots: [s(me.id, 'Ada', 0), s(null, 'Bob', 1)], wins: [2, 1], winner: 0, results: [], deltas: { [me.id]: { r: 1012, d: 12 } } }, tour: null }); }, chests);
const slow = (k) => A.state((k) => document.querySelectorAll('.board .won').forEach((e) => e.getAnimations({ subtree: true }).forEach((a) => { a.playbackRate = k; })), k), to = (ms) => A.state((ms) => document.querySelectorAll('.board .won').forEach((e) => e.getAnimations({ subtree: true }).forEach((a) => { a.pause(); a.currentTime = ms; })), ms);
try {
  await win([0]); await A.page.waitForSelector('.board .won'); assert.equal(await A.page.locator('.won .dr').count(), 0, 'le coffre en bois reste simple'); await sleep(900); await A.shot('b0-bois');
  for (const [w, h] of [[390, 844], [320, 568]]) { await A.page.setViewportSize({ width: w, height: h });
    for (const c of w === 390 ? [[1], [3], [5], [1, 4]] : [[5], [1, 4]]) {
      await win(c); await A.wait((n) => document.querySelectorAll('.won .dr').length === n, c.length); const n = c.join('-') + '-' + w;
      if (w === 390 && c[0] === 5) for (const ms of [560, 720, 830, 960, 1100]) { await to(ms); await A.shot(`b-${n}-${ms}`); }
      await slow(1); await A.state(() => document.querySelectorAll('.board .won').forEach((e) => e.getAnimations({ subtree: true }).forEach((a) => a.play()))); await sleep(c.length > 1 ? 2100 : 1700); await A.shot(`b-${n}`);
      const q = await A.state(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, out: [...document.querySelectorAll('.won .dr>b, .won .dr .cx, .cards, .tapto')].filter((e) => { const r = e.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.top < -1; }).map((e) => e.className || e.tagName) })); assert.ok(q.sw <= q.iw, `défilement ${q.sw}`); assert.deepEqual(q.out, [], n + ' déborde'); log('coffres', n, 'ok');
    } }
  assert.deepEqual(A.errors, []); log('butin ok');
} finally { await b.close(); }
