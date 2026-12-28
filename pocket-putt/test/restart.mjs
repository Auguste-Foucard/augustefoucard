// Redémarrage du serveur pendant un match : le compte, le salon et la partie doivent survivre. Lance son propre serveur, port 8799.
import assert from 'node:assert/strict'; import { spawn } from 'node:child_process'; import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os';
process.env.URL = 'http://localhost:8799/essai-local-0000/'; const { chromium, log, player, sleep, uniq } = await import('./e2e-lib.mjs'), dir = mkdtempSync(tmpdir() + '/ppl-');
const up = async () => { const p = spawn('npx', ['wrangler', 'dev', '--port', '8799', '--inspector-port', '9399', '--persist-to', dir], { stdio: 'ignore', detached: true }); for (let i = 0; i < 60; i++) { try { if ((await fetch(process.env.URL)).ok) return p; } catch {} await sleep(300); } throw new Error('serveur muet'); }, down = async (p) => { process.kill(-p.pid, 'SIGTERM'); await sleep(1500); };
let srv = await up(); const b = await chromium.launch(), A = await player(b, uniq('Rex'));
try {
  await A.signup(); await A.a('sheet:duel'); await A.a('so:adv:true'); await A.a('so:lvl:0'); await A.a('so:bo:1'); await A.a('go'); await A.wait(() => __ppl.game.m?.phase === 'play'); await A.myTurn(); await A.playTurn(); const id = await A.state(() => __ppl.S.me.id);
  await down(srv); log('serveur coupé'); assert.equal(await A.state(() => __ppl.net.up), false); srv = await up(); await A.wait(() => __ppl.net.up, null, 30000); log('reconnecté'); await sleep(1500);
  const s = await A.state(() => ({ id: __ppl.S.me.id, room: !!__ppl.S.room, m: __ppl.game.m?.phase })); log(s); assert.equal(s.id, id); assert.ok(s.room && s.m); await A.playMatch(200000); assert.equal(await A.state(() => __ppl.S.me.p.tot.games), 1); log('match terminé après redémarrage'); assert.equal(await A.state(() => window.__desync ?? 0), 0);
} finally { await b.close(); await down(srv); }
