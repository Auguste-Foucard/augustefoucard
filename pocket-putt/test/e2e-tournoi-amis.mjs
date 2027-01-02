// Tournoi à deux amis : mêmes parcours et même décor au même tour, observation depuis le tableau, retour au menu après une défaite.
import assert from 'node:assert/strict'; import { chromium, log, player, sleep, uniq } from './e2e-lib.mjs';
const b = await chromium.launch(), A = await player(b, uniq('Ana')), B = await player(b, uniq('Bea')); await Promise.all([A.signup(), B.signup()]);
const touche = async (p, sel, nom) => { const l = p.page.locator(sel); let ok = 0; for (let i = 0; i < await l.count() && !ok; i++) { if (!(await l.nth(i).isVisible())) continue; await l.nth(i).tap(); await p.page.waitForSelector('#fiche .fic,#fiche.mini .mt'); await sleep(250); await p.tap('#fiche .x'); await p.page.waitForSelector('#fiche', { state: 'detached' }); assert.ok(await l.count(), nom + ' : écran toujours là'); ok = 1; } assert.ok(ok, nom); log('fiche depuis', nom); };
const ib = await B.state(() => __ppl.S.me.id), tour = (p) => p.state(() => __ppl.S.room?.tour ?? null);
// Les deux joueurs doivent être tirés dans deux matchs différents.
for (let k = 0; ; k++) {
  assert.ok(k < 12, 'tirage'); await A.state(() => __ppl.net.ask('create', { mode: 'tour', size: 8 })); await A.wait(() => __ppl.S.room?.mode === 'tour'); await B.state((c) => __ppl.net.ask('join', { code: c }), await A.state(() => __ppl.S.room.code)); await B.wait(() => !!__ppl.S.room); await B.state(() => __ppl.net.ask('ready', { on: true })); await sleep(200); await A.state(() => __ppl.net.ask('start')); await A.wait(() => __ppl.S.room?.tour?.stages.length); await B.wait(() => __ppl.S.room?.tour?.stages.length);
  const t = await tour(A); if (!t.stages[0].some((p) => t.entries[p.a].uids.length && t.entries[p.b].uids.length)) break; for (const p of [A, B]) { await p.state(() => __ppl.net.ask('leave')); await p.wait(() => !__ppl.S.room); }
}
// En course : la flèche ramène au menu sans abandonner, le bandeau ramène au tableau.
await A.a('tourmenu'); await A.page.waitForSelector('.home'); await A.page.waitForSelector('.aside'); await A.shot('t1-menu-en-course'); assert.ok((await tour(B)) && (await tour(A))); await A.a('toroom'); await A.page.waitForSelector('.bracket'); log('menu en course ok');
for (const p of [A, B]) await p.a('tourgo'); for (const p of [A, B]) { await p.wait(() => !!__ppl.game.m); await p.ready(); }
const look = (p) => p.state(() => { const G = __ppl.game; return { l: G.m.courses.slice(0, 2), pal: getComputedStyle(document.documentElement).getPropertyValue('--edge') }; }), la = await look(A), lb = await look(B); assert.deepEqual(la, lb, 'mêmes parcours et même décor'); log('mêmes terrains', la.l.join(' '), la.pal);
// A abandonne : battue, elle voit le tableau, regarde B, revient, puis va au menu.
await A.state(() => { __ppl.S.sheet = null; }); await A.a('pause'); await A.a('askquit'); await A.a('quit'); await A.page.waitForSelector('.cer.pret', { timeout: 15000 }); await sleep(400); await A.shot('t2-place'); await touche(A, '.cer .av[data-u]', 'le classement du tournoi'); await A.tap('.cer h1'); await A.page.waitForSelector('.bracket'); await touche(A, '.bracket span [data-u]', 'le tableau du tournoi'); await A.page.waitForSelector('.foot [data-a="watch:' + ib + '"]', { timeout: 15000 }); await sleep(300); await A.shot('t2-battue'); assert.equal(await A.page.locator('.pair .see').count(), 1);
await A.a('watch:' + ib); await A.wait(() => __ppl.game.m && __ppl.game.me === -1); await B.wait(() => __ppl.game.m.eyes === 1); await sleep(500); await A.shot('t3-observe'); await A.a('pause'); await A.a('askquit'); await A.wait(() => !__ppl.game.m); await A.page.waitForSelector('.bracket'); log('observation sans être amis ok');
await A.a('tourmenu'); await A.page.waitForSelector('.home'); await sleep(200); await A.shot('t4-menu-apres-defaite'); assert.equal(await A.page.locator('.aside').count(), 1); await A.a('toroom'); await A.page.waitForSelector('.bracket');
// Fin du match de B, observée jusqu'au bout, puis tour suivant sur d'autres parcours.
await A.a('watch:' + ib); await A.wait(() => !!__ppl.game.m); await B.playMatch(); const v = await B.state(() => document.querySelector('.board h1').textContent); await A.page.waitForSelector('[data-a=unwatch]'); await sleep(300); await A.shot('t5-fin-observee'); await A.a('unwatch'); await A.page.waitForSelector('.bracket'); log('B', v);
await sleep(950); await B.tap('.board b[data-u]'); await B.page.waitForSelector('.bracket'); // toucher un pseudo fait continuer

if (v.startsWith('Victoire')) { await B.a('tourgo', 60000); await B.wait(() => !!__ppl.game.m); await B.ready(); const l = (await look(B)).l; assert.ok(!l.some((x) => la.l.includes(x)), 'autres parcours au tour suivant'); log('tour suivant', l.join(' ')); await B.state(() => { __ppl.net.send('quit'); }); }
// A quitte pour de bon et peut jouer autre chose.
await A.a('tourmenu'); await A.page.waitForSelector('.home'); await sleep(200); if (await A.page.locator('.aside').count()) await A.a('leave'); await A.wait(() => !__ppl.S.room); await A.a('jouer'); await A.wait(() => !!__ppl.game.m, null, 30000); log('nouvelle partie ok');
for (const x of [A, B]) assert.deepEqual(x.errors, []); log('tournoi entre amis ok'); await b.close();
