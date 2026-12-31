// Vrais comptes, vraies connexions, vraies 15 secondes : qui se retrouve avec qui, dans chaque mode. Banc lancé avec QWAIT=15000.
import assert from 'node:assert/strict'; import crypto from 'node:crypto';
import { ligOpen } from '../src/shared/ligue.ts';
const FN = process.env.FN, RT = process.env.URL.replace('http', 'ws') + 'rt', sleep = (ms) => new Promise((r) => setTimeout(r, ms)), T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(5), ...a);
const post = async (b) => (await fetch(FN, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).json();
class P {
  room = null; queue = null; match = null; id = 0; hist = [];
  constructor(n) { this.name = n; }
  async in() {
    const r = await post({ op: 'api', path: 'signup', body: { name: this.name + crypto.randomBytes(3).toString('hex'), pw: 'motdepasse1', avatar: 'golf' } }); assert.ok(r.tk, JSON.stringify(r)); this.tk = r.tk; this.c = crypto.randomBytes(16).toString('hex');
    this.ws = new WebSocket(RT); await new Promise((ok) => (this.ws.onopen = ok)); this.ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.event === 'broadcast' && m.payload?.event === 'm') this.eat(m.payload.payload); }; this.ws.send(JSON.stringify({ topic: 'realtime:ppl-' + this.c, event: 'phx_join', payload: {}, ref: '1' })); await sleep(150);
    this.eat(await post({ op: 'open', tk: this.tk, c: this.c })); this.t = setInterval(() => post({ op: 'beat', c: this.c }).then((r) => this.eat(r)).catch(() => {}), 1000); return this;
  }
  eat(p) { for (const m of p.m ?? []) { if (m.t === 'me') this.uid = m.id; if (m.t === 'room') this.room = m.room; if (m.t === 'queue') { this.queue = m.on; this.hist.push(m.on?.o ?? null); } if (m.t === 'match') { this.match = m.m; this.at = Date.now(); } if (m.t === 'void') { this.match = null; this.voided = true; } if (m.t === 're') this.re = m; } }
  async ask(t, b = {}) { this.re = null; this.eat(await post({ op: 'msg', c: this.c, b: crypto.randomBytes(8).toString('hex'), m: [{ t, id: ++this.id, ...b }] })); return this.re; }
  async go(mode) { this.match = null; this.at = 0; this.s = Date.now(); const r = await this.ask('quick', { mode }); assert.ok(!r?.error, r?.error); }
  async until(f, ms = 25000) { const t = Date.now(); while (!f(this)) { if (Date.now() - t > ms) throw new Error(this.name + ' : trop long ' + f); await sleep(50); } }
  bye() { clearInterval(this.t); return post({ op: 'bye', c: this.c }); }
}
if (process.env.SCN === 'seul') { // personne en ligne : à peine quatre secondes ; quelqu'un de libre : la vraie recherche ; tous en partie : entre les deux
  const x = await new P('s').in(); for (const mode of ['duel', 'trio', 'ffa']) { await x.go(mode); await x.until((z) => z.match); const w = x.at - x.s; log('seul en ligne,', mode, w, 'ms'); assert.ok(w > 3000 && w < 4800); await x.ask('quit'); await x.ask('leave'); await sleep(400); }
  const y = await new P('t').in(); await x.go('duel'); await x.until((z) => z.match); let w = x.at - x.s; log('un joueur libre en ligne', w, 'ms'); assert.ok(w > 14000 && w < 17000);
  await y.go('duel'); await y.until((z) => z.match); w = y.at - y.s; log('un joueur en partie', w, 'ms'); assert.ok(w > 9000 && w < 12000); log('fin seul'); process.exit(0);
}
if (process.env.SCN === 'plein') { // huit salons, huit vrais joueurs : tableau complet tout de suite, et un absent ne bloque pas son adversaire
  const l = []; for (let z = 0; z < 8; z++) l.push(await new P('t').in()); for (const x of l) await x.ask('create', { mode: 'tour', size: 8 }); const t = Date.now(); for (const x of l) await x.ask('start'); for (const x of l) await x.until((y) => y.room?.tour, 5000); log('tableau de huit vrais joueurs en', Date.now() - t, 'ms');
  const u = l[0].room.tour; assert.ok(u.pub); assert.ok(u.entries.every((e) => e.uids.length === 1)); const p = u.stages[0][0], [x, y] = [p.a, p.b].map((e) => l.find((z) => z.uid === u.entries[e].uids[0])); await x.ask('tourgo'); await sleep(5000); assert.equal(x.match, null, 'on laisse le temps à l’adversaire'); await x.until((z) => z.match, 50000); assert.equal(x.match.id, y.match.id); assert.equal(l.filter((z) => z.match).length, 2, 'les autres matchs attendent encore'); log('adversaire absent : match lancé après', Date.now() - t, 'ms'); log('fin rencontre'); process.exit(0);
}
const N = (process.env.ONLY ?? 'a b c d e f g h i j k l m n o p q r s').split(' '), all = []; for (let i = 0; i < N.length; i += 4) all.push(...(await Promise.all(N.slice(i, i + 4).map((n) => new P(n).in())))); const [a, b, c, d, e, f, g, h, i, j, k, l, m, n, o, p, q, r, s] = all; log(all.length, 'comptes connectés');
const hum = (m) => m.slots.filter((s) => s.uid).length, bots = (m) => m.slots.filter((s) => s.bot).length, wait = (x) => x.at - x.s;
await Promise.all([
  (async () => { // 1v1
    await Promise.all([a.go('duel'), b.go('duel')]); await a.until((x) => x.match); await b.until((x) => x.match); assert.equal(a.match.id, b.match.id); assert.equal(bots(a.match), 0); assert.ok(wait(a) < 3000); log('1v1 simultané : ensemble en', wait(a), 'ms');
    await c.go('duel'); await sleep(11000); assert.equal(c.match, null, 'pas de virtuel avant la fin'); await d.go('duel'); await c.until((x) => x.match, 3000); await d.until((x) => x.match, 3000); assert.equal(c.match.id, d.match.id); log('1v1, arrivé 11 s plus tard : ensemble');
    // celui qui annule après la rencontre sort ; l'autre reprend la file et finit par jouer sans lui
    await c.ask('cancel'); await d.until((x) => x.voided && x.queue); const t = Date.now(); await d.until((x) => x.match); assert.equal(bots(d.match), 1); assert.ok(Date.now() - t < 12000); assert.equal((await c.ask('sync')).match, null); log('1v1 annulé après la rencontre : l’autre rejoue en', Date.now() - t, 'ms');
  })(),
  (async () => { // 2v2 : trois joueurs seuls, une place virtuelle
    await e.go('duo'); await sleep(3000); await Promise.all([f.go('duo'), g.go('duo')]); for (const x of [e, f, g]) await x.until((y) => y.match); assert.equal(new Set([e, f, g].map((x) => x.match.id)).size, 1); assert.equal(hum(e.match), 3); assert.equal(bots(e.match), 1); assert.ok(wait(e) > 14000 && wait(e) < 18000, String(wait(e))); assert.ok(e.hist.includes(2), 'joueurs trouvés affichés'); log('2v2 à trois : une seule partie en', wait(e), 'ms');
  })(),
  (async () => { // 3v3 : une équipe de deux et quatre joueurs seuls, complet, donc sans attendre
    await h.ask('create', { mode: 'trio', team2: true }); await i.ask('join', { code: h.room.code }); await sleep(300); h.s = Date.now(); assert.ok(!(await h.ask('start')).error); await Promise.all([j, k, l, m].map((x) => x.go('trio'))); for (const x of [h, i, j, k, l, m]) await x.until((y) => y.match); const z = h.match; assert.equal(bots(z), 0); assert.equal(hum(z), 6); const side = (x) => z.slots.find((s) => s.uid === x.uid).team; assert.equal(side(h), side(i), 'les deux amis ensemble'); assert.ok(h.at - h.s < 9000); log('3v3 complet sans virtuel en', h.at - h.s, 'ms');
  })(),
  (async () => { // tournoi : trois salons différents, un seul tableau
    for (const x of [n, o, p]) { await x.ask('create', { mode: 'tour', size: 8 }); } const t = Date.now(); await n.ask('start'); await sleep(2500); await o.ask('start'); await p.ask('start'); for (const x of [n, o, p]) await x.until((y) => y.room?.tour); const l = Date.now() - t; assert.equal(new Set([n, o, p].map((x) => x.room.tour.id)).size, 1); assert.equal(n.room.tour.entries.filter((z) => z.uids.length).length, 3); assert.equal(n.room.tour.entries.length, 8); assert.ok(l > 14000 && l < 18000, String(l)); log('tournoi : trois joueurs dans le même tableau en', l, 'ms');
    await n.ask('tourgo'); await sleep(400); log('match de tournoi', n.match ? 'lancé' : 'attend son adversaire');
  })(),
  (async () => { // annulation, puis départ : plus rien ne se lance
    await q.go('ffa'); await r.go('ffa'); await sleep(1500); await q.ask('cancel'); assert.equal(q.queue, null); await r.bye(); const t = Date.now(); while (Date.now() - t < 18000) { assert.equal(q.match, null); await sleep(200); } assert.equal((await q.ask('sync')).match, null); assert.equal(q.room, null); log('annulé : rien ne s’est lancé en 18 s');
    // annulation pile à l'échéance, quarante fois au même instant que la formation d'une partie
    let vides = 0; for (let z = 0; z < 6; z++) { await q.go('ffa'); const s0 = s.go('ffa'); await Promise.all([s0, q.ask('cancel')]); await sleep(150); assert.equal(q.queue, null); assert.equal((await q.ask('sync')).match, null); await s.ask('cancel'); vides++; } log('annulations simultanées :', vides, 'sur 6 sans partie');
    // à deux : deux joueurs seuls, de salons différents, font équipe (Ligue si elle est ouverte, sinon tournoi à deux)
    const lig = ligOpen(Date.now()); for (const x of [q, s]) { await x.ask('create', lig ? { mode: 'tour', lig: true } : { mode: 'tour', team: 2 }); assert.ok(x.room); await x.ask('start'); } for (const x of [q, s]) await x.until((y) => y.room?.tour); assert.equal(q.room.tour.id, s.room.tour.id); assert.ok(q.room.tour.entries.some((z) => z.uids.length === 2)); log(lig ? 'Ligue' : 'tournoi à deux', ': les deux joueurs seuls sont dans la même équipe');
  })(),
]);
for (const x of all) { clearInterval(x.t); x.ws.close(); } log('fin rencontre'); process.exit(0);
