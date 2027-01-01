// Force et Précision plafonnées : la page Améliorer le dit, et la barre ne dépasse jamais.
import assert from 'node:assert/strict';
import { chromium, log, player, sleep, uniq } from './e2e-lib.mjs';
const b = await chromium.launch(), A = await player(b, uniq('Pla')); await A.signup();
const look = async (n, ball, w) => { await A.page.setViewportSize({ width: w, height: 844 }); await A.state(([n, ball]) => { const p = __ppl.S.me.p; p.up = { pow: n, pre: n }; p.balls[ball] = { lvl: 5 }; p.ball = ball; __ppl.S.coll = 'stats'; }, [n, ball]); await A.a('tab:coll'); await sleep(250); await A.shot(`${ball}-${n}-${w}`); return A.state(() => [...document.querySelectorAll('.stat')].map((e) => ({ v: +e.querySelector('.row em').textContent, max: /le maximum/.test(e.textContent), bar: [...e.querySelectorAll('.lvb i')].reduce((s, i) => s + parseFloat(i.style.width), 0), over: e.scrollWidth > e.clientWidth }))); };
for (const w of [320, 390]) { let r = await look(20, 'lave', w); log(JSON.stringify(r)); assert.equal(r[0].v, 130); assert.ok(r[0].max); assert.ok(r[1].v <= 110); assert.ok(r.every((x) => x.bar <= 100.01 && !x.over)); r = await look(3, 'atlas', w); log(JSON.stringify(r)); assert.ok(r.every((x) => !x.max)); }
assert.deepEqual(A.errors, []); await b.close(); log('fin plafonds');
