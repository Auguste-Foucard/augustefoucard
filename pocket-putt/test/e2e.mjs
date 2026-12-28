// Scénario principal : deux téléphones distincts, un salon, un 2v2 contre deux bots. Puis 1v1, coupure réseau, persistance.
import assert from 'node:assert/strict'; import { chromium, log, player, sleep, uniq } from './e2e-lib.mjs';
const b = await chromium.launch(), A = await player(b, uniq('Ada')), B = await player(b, uniq('Bob'), { device: 'iPhone SE' });
await A.signup(); await A.shot('01-accueil'); log('compte A créé');
await A.a('sheet:duo'); await A.a('mkroom'); await A.page.waitForSelector('.bigcode'); const code = await A.page.textContent('.bigcode'); await A.shot('02-salon'); log('salon', code);
await B.signup('#salon=' + code); await B.wait(() => __ppl.S.room?.seats.filter((s) => s).length === 2); log('B a rejoint par le lien'); await B.a('ready:1'); await A.wait(() => __ppl.S.room.ready.length === 1); await A.shot('03-salon-pret'); await A.a('start');
await Promise.all([A, B].map((p) => p.wait(() => __ppl.game.m?.mode === 'duo'))); await A.page.waitForSelector('.intro .vc:nth-child(2)'); await sleep(500); await A.shot('03-presentation'); assert.equal(await A.page.locator('.intro .vc').count(), 4); assert.equal(await A.page.locator('.intro .five .w, .intro .five .l').count(), 10); await A.a('pret'); assert.ok(await A.wait(() => __ppl.game.m.go.length === 1)); await B.ready(); for (let k = 0; k < 400 && !(await A.state(() => __ppl.game.canShoot())); k++) { await B.playTurn(); await sleep(100); } let aimed = false;
await A.drag(300, -700, async () => { await sleep(120); await A.shot('04-visee'); aimed = await A.state(() => __ppl.game.aim?.ok); }); assert.ok(aimed);
const [na, nb] = await Promise.all([A.playMatch(), B.playMatch()]); await A.shot('05-fin'); await B.shot('05-fin-b'); log('2v2 terminé', na, nb);
const ra = await A.state(() => __ppl.S.me.p.tot), sc = await Promise.all([A, B].map((p) => p.state(() => document.querySelector('.board h2').textContent))); assert.equal(sc[0], sc[1]); assert.equal(ra.games, 1); assert.equal(ra.duo, 1);
// Revanche en 1v1 l'un contre l'autre
await A.a('toroom'); await B.a('toroom'); await A.a('ropts'); await A.a('ro:mode:duel'); await A.a('ro:bo:1'); await A.tap('.x'); await B.a('ready:1'); await A.wait(() => __ppl.S.room.ready.length === 1); await A.a('start'); await A.wait(() => __ppl.game.m?.mode === 'duel'); log('1v1 lancé');
await Promise.all([A.ready(), B.ready()]); await B.ctx.setOffline(true); await B.state(() => __ppl.net.ws.close()); const vu = await A.wait(() => __ppl.game.m.slots.some((s) => s.away), null, 20000).then(() => true, () => false); await B.ctx.setOffline(false); await B.wait(() => __ppl.net.up && __ppl.game.m?.phase === 'play', null, 15000); assert.ok(vu, 'A voit la coupure de B'); log('B reconnecté dans le match');
await Promise.all([A.playMatch(), B.playMatch()]); const w = await Promise.all([A, B].map((p) => p.state(() => document.querySelector('.board h1').textContent))); assert.deepEqual([...w].sort(), ['Défaite', 'Victoire !']); log('1v1 terminé', w);
await A.a('menu'); await B.a('menu');
// Amis
await A.a('tab:friends'); const codeB = await B.state(() => __ppl.S.me.code); await A.page.fill('#fc', codeB); await A.tap('form .btn'); await B.a('tab:friends'); await B.tap('[data-a^="answer"]'); await A.wait(() => __ppl.S.fr.list[0]?.st === 'free'); await A.shot('06-amis'); log('amis');
// Amélioration, puis persistance dans une session totalement neuve
await A.a('tab:coll'); await A.a('coll:stats'); await A.a('stat:pow'); await A.wait(() => __ppl.S.me.p.stats.pow === 2); const before = await A.state(() => JSON.stringify(__ppl.S.me.p)); await A.shot('07-niveaux');
const A2 = await player(b, A.name); await A2.page.goto(A.page.url()); await A2.page.click('[data-a="step:login"]'); await A2.page.fill('#name', A.name); await A2.page.fill('#pw', 'motdepasse'); await A2.page.click('.btn.big'); await A2.wait(() => !!__ppl.S.me); assert.equal(await A2.state(() => JSON.stringify(__ppl.S.me.p)), before); log('progression retrouvée sur un autre appareil');
for (const p of [A, B]) { assert.equal(await p.state(() => window.__desync ?? 0), 0, 'désynchronisation'); assert.deepEqual(p.errors, []); } log('TOUT EST BON'); await b.close();
