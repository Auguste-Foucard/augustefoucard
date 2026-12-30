// Tutoriel : proposé à un nouveau joueur, joué au doigt, sans rien envoyer au serveur ; se passe, se revoit, et disparaît devant une vraie partie.
import assert from 'node:assert/strict';
import { chromium, log, player, sleep, uniq } from './e2e-lib.mjs';
const b = await chromium.launch(), A = await player(b, uniq('Tuto'), { tuto: true, device: process.env.DEVICE });
await A.signup(); await A.page.waitForSelector('#tuto', { timeout: 6000 }); await sleep(700); await A.shot('tuto-1-pose'); assert.match(await A.page.textContent('#tuto .say'), /Pose ta balle/);
await A.seat(); await sleep(1300); assert.match(await A.page.textContent('#tuto .say'), /Tire en arrière/); await A.shot('tuto-2-vise'); assert.ok(await A.state(() => __ppl.game.aim?.id === -7), 'la démonstration montre la visée');
await sleep(300); await A.drag(0, -550, async () => { await sleep(150); assert.match(await A.page.textContent('#tuto .say'), /Lâche/); await A.shot('tuto-3-lache'); });
await sleep(400); await A.shot('tuto-4-roule'); await A.page.waitForSelector('.regles', { timeout: 15000 }); await sleep(500); await A.shot('tuto-5-regles'); assert.equal(await A.state(() => __ppl.game.m.balls[0].shots), 1); log('rentrée au premier tir');
assert.equal(await A.state(() => __ppl.S.me.p.tot.shots), 0, 'aucune statistique'); await A.a('tutoend'); await sleep(300); assert.ok(await A.state(() => !__ppl.game.m && !document.querySelector('#tuto') && !__ppl.game.local && !document.body.classList.contains('film')));
await A.page.reload(); await A.wait(() => !!__ppl.S.me); await sleep(1500); assert.equal(await A.page.locator('#tuto').count(), 0, 'une seule fois');
// revoir, rater exprès, puis passer
await A.a('settings'); await A.a('tuto'); await A.page.waitForSelector('#tuto'); await A.seat(); await sleep(200); await A.drag(40, -60); await A.wait(() => /Presque/.test(document.querySelector('#tuto .say')?.textContent ?? ''), null, 15000); await sleep(900); await A.shot('tuto-6-encore'); await A.a('tutoend'); await sleep(300); assert.ok(await A.state(() => !__ppl.game.m)); log('raté, repris, passé');
// une vraie partie depuis la dernière carte
await A.a('settings'); await A.a('tuto'); await A.seat(); await sleep(200); await A.drag(0, -550); await A.page.waitForSelector('.regles', { timeout: 15000 }); await A.a('tutojouer'); await A.wait(() => __ppl.game.m && !__ppl.game.m.film, null, 40000); await sleep(300); assert.ok(await A.state(() => !document.querySelector('#tuto') && !document.querySelector('.regles') && !__ppl.game.local && !document.body.classList.contains('tuto'))); log('vraie partie lancée');
assert.deepEqual(A.errors, []); await b.close(); log('fin tutoriel');
