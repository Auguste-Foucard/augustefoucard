// Boutique, côté serveur : vrais comptes, faux Stripe (webhooks signés). Banc lancé avec STRIPE=1.
import assert from 'node:assert/strict'; import crypto from 'node:crypto'; import { PACKS, SWAPS } from '../src/shared/shop.ts';
const FN = process.env.FN, U = new URL(process.env.URL), RT = process.env.URL.replace('http', 'ws') + 'rt', FAUX = `http://localhost:${Number(U.port) + 9}/_`, log = (...a) => console.log(...a);
const post = async (b) => (await fetch(FN, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).json(), F = async (f, o = {}) => (await (await fetch(FAUX, { method: 'POST', body: JSON.stringify({ f, ...o }) })).json()).v, sql = async (q) => (await fetch(U.origin + '/sql', { method: 'POST', body: q })).json();
class P {
  id = 0; me = null;
  async in() { const r = await post({ op: 'api', path: 'signup', body: { name: 'a' + crypto.randomBytes(4).toString('hex'), pw: 'motdepasse1' } }); this.tk = r.tk; return this.open(); }
  async open() { this.c = crypto.randomBytes(16).toString('hex'); this.ws = new WebSocket(RT); await new Promise((ok) => (this.ws.onopen = ok)); this.ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.event === 'broadcast' && m.payload?.event === 'm') this.eat(m.payload.payload); }; this.ws.send(JSON.stringify({ topic: 'realtime:ppl-' + this.c, event: 'phx_join', payload: {}, ref: '1' })); await new Promise((f) => setTimeout(f, 60)); this.eat(await post({ op: 'open', tk: this.tk, c: this.c })); return this; }
  eat(p) { if (p.o !== undefined) this.o = p.o; for (const m of p.m ?? []) { if (m.t === 'me') this.me = m; if (m.t === 're') this.re = m; } }
  async ask(t, b = {}) { this.re = null; this.eat(await post({ op: 'msg', c: this.c, b: crypto.randomBytes(8).toString('hex'), m: [{ t, id: ++this.id, ...b }] })); return this.re; }
  buy(pack, o = {}) { return post({ op: 'pay', c: this.c, pack, ok: 1, ...o }); } shop() { return post({ op: 'shop', c: this.c }); }
  async fresh() { await this.ask('thanks', { of: 'x' }); const o = this.c; this.ws.close(); await post({ op: 'bye', c: o }); return this.open(); }
  async beat() { const r = await post({ op: 'beat', c: this.c }); this.eat(r); return r; }
  get g() { return this.me.p.gems; }
}
const last = async () => (await F('')).sessions.at(-1), row = async (id) => (await sql(`select * from ppl.pay where id='${id}'`))[0], a = await new P().in(), b = await new P().in(), nap = (ms) => new Promise((f) => setTimeout(f, ms));

// ---- vente fermée, essai réservé, puis ouverte
await sql("update ppl.conf set v='off' where k='SHOP'"); assert.equal((await a.shop()).on, false); assert.match((await a.buy('d100')).error, /pas ouverte/); assert.equal((await F('')).log.length, 0, 'aucun appel à Stripe');
await sql(`insert into ppl.conf values('SHOP_TEST','${a.me.id}')`); assert.deepEqual([(await a.shop()).test, (await b.shop()).on], [true, false]); assert.match((await b.buy('d100')).error, /pas ouverte/);
assert.ok((await a.buy('d100')).url); let s = await last(); assert.equal(s.livemode, false); assert.equal((await row(s.id)).live, false);
assert.equal(await F('send', { type: 'checkout.session.completed', object: { ...s, payment_status: 'paid' }, live: true }), 400, 'un événement « réel » signé par la clé d’essai est refusé'); await a.fresh(); assert.equal(a.g, 5);
await sql("delete from ppl.conf where k='SHOP_TEST'"); await sql("update ppl.conf set v='live' where k='SHOP'"); const sel = (await sql("select v from ppl.conf where k='SELLER'"))[0].v, half = JSON.stringify({ ...JSON.parse(sel), med: null }); assert.equal((await post({ op: 'legal' })).seller.name, 'Prénom Nom'); await sql(`update ppl.conf set v='${half}' where k='SELLER'`); assert.equal((await a.shop()).on, false, 'pas de vente réelle sans médiateur'); assert.deepEqual(Object.keys((await post({ op: 'legal' })).seller).sort(), ['mail', 'name', 'vat'], 'coordonnées cachées tant que la vente est fermée'); await sql(`update ppl.conf set v='${sel}' where k='SELLER'`); assert.equal((await a.shop()).on, true); log('ouverture : fermée, essai, réelle');

// ---- produits, prix et webhook créés une seule fois, même demandés ensemble
let [x, y] = await Promise.all([a.buy('d300'), b.buy('d700')]); assert.ok(x.url && y.url, JSON.stringify([x, y])); let st = await F(''); const mine = st.prices.slice(-5); assert.equal(st.prices.length, 10); assert.equal(st.hooks.length, 2); assert.deepEqual(mine.map((p) => p.unit_amount).sort((m, n) => m - n), PACKS.map((p) => p.cents)); log('Stripe préparé une fois : 5 produits, 5 prix, 1 webhook par mode');

// ---- prix et quantités : seul le catalogue compte
for (const o of [{ pack: 'd9' }, { pack: 'd100', ok: 0 }, { pack: 'd100', ok: true }, { pack: { id: 'd100' } }]) assert.ok((await a.buy(o.pack, o)).error); await a.buy('d4000', { cents: 1, gems: 999999, price: 1, amount: 1, uid: b.me.id }); s = await last(); assert.deepEqual([s.amount_total, s.client_reference_id, (await row(s.id)).gems], [4999, a.me.id, 4000]); log('prix et quantité envoyés par le client : ignorés');

// ---- signatures
const good = await F('') && JSON.stringify({ id: 'evt_1', type: 'checkout.session.completed', livemode: true, data: { object: { ...s, payment_status: 'paid', payment_intent: 'pi_x' } } });
assert.equal(await F('raw', { raw: good, sig: 't=1,v1=00' }), 400); assert.equal(await F('raw', { raw: good, sig: `t=${Math.floor(Date.now() / 1000)},v1=${'a'.repeat(64)}` }), 400); assert.equal(await F('raw', { raw: good, old: 900 }), 400, 'vieux message rejoué'); assert.equal((await fetch(FN + '/stripe', { method: 'POST', body: good })).status, 400); await a.fresh(); assert.equal(a.g, 5); log('signatures fausses, absentes ou périmées : refusées');

// ---- paiement, vingt confirmations en même temps, un seul crédit
s.payment_status = 'paid'; await Promise.all([F('pay', { id: s.id, tell: true }), ...Array.from({ length: 12 }, () => F('raw', { raw: good })), ...Array.from({ length: 7 }, () => a.shop())]); await a.fresh(); assert.equal(a.g, 4005); assert.deepEqual(a.me.bought, [{ id: s.id, gems: 4000 }]); assert.equal((await row(s.id)).st, 'paid'); log('vingt confirmations simultanées : 4 000 diamants, une seule fois');
await a.ask('thanks', { of: s.id }); await a.fresh(); assert.equal(a.me.bought, undefined); assert.equal(await F('raw', { raw: good }), 200); await a.fresh(); assert.equal(a.g, 4005); const big = s;

// ---- montant, devise ou compte différents
for (const bad of [{ amount_total: 1 }, { currency: 'usd' }, { client_reference_id: b.me.id }, { metadata: { game: 'ppl', pack: 'd4000' } }]) { const c = await new P().in(); await c.buy('d100'); const t = await last(); await F('send', { type: 'checkout.session.completed', object: { ...t, payment_status: 'paid', ...bad } }); await c.fresh(); assert.equal(c.g, 5); assert.equal((await row(t.id)).st, 'odd'); assert.match((await c.buy('d100')).error, /suspendus/); } await F('send', { type: 'checkout.session.completed', object: { id: 'cs_autre', payment_status: 'paid', metadata: {} } }); log('commande modifiée : aucun crédit');

// ---- webhook jamais arrivé : le serveur relit la commande
await F('mute', { on: true }); await b.buy('d1500'); s = await last(); assert.equal((await b.shop()).wait >= 1, true); await b.fresh(); assert.equal(b.g, 5, 'non payé, non crédité'); await F('pay', { id: s.id }); await nap(3200); await b.shop(); await b.fresh(); assert.equal(b.g, 1505); await F('mute', { on: false }); await F('pay', { id: s.id, tell: true }); await b.fresh(); assert.equal(b.g, 1505); log('webhook perdu : retrouvé au retour du joueur, puis pas crédité une seconde fois');

// ---- remboursements et litiges
const ch = (z, n) => ({ id: 'ch_1', payment_intent: z.payment_intent, amount: z.amount_total, amount_refunded: n, metadata: { game: 'ppl' } }); st = await F(''); const S1 = st.sessions.find((z) => z.id === s.id);
await F('send', { type: 'charge.refunded', object: ch(S1, 1000) }); await b.fresh(); assert.equal(b.g, 1505 - 750); await F('send', { type: 'charge.refunded', object: ch(S1, 1000) }); await b.fresh(); assert.equal(b.g, 755, 'même remboursement reçu deux fois'); assert.equal((await b.ask('swap', { g: 500 })).coins, 17500); await F('send', { type: 'charge.refunded', object: ch(S1, 1999) }); await b.fresh(); assert.equal(b.g, 0); let R = await row(s.id); assert.deepEqual([R.st, R.ref, R.back, R.due], ['refunded', 1500, 1005, 495]); assert.match((await b.buy('d100')).error, /suspendus/);
const S2 = st.sessions.find((z) => z.id === big.id), D = (type, status) => F('send', { type, object: { id: 'dp_1', payment_intent: S2.payment_intent, status } }); await a.fresh(); await D('charge.dispute.created', 'needs_response'); await a.fresh(); assert.equal(a.g, 5); assert.match((await a.buy('d100')).error, /suspendus/); await D('charge.dispute.closed', 'won'); await D('charge.dispute.closed', 'won'); await a.fresh(); assert.equal(a.g, 4005); assert.ok((await a.buy('d100')).url); log('remboursement partiel, total, répété ; litige ouvert puis gagné');

// ---- échanges
for (const o of SWAPS) { const c0 = a.me.p.coins, g0 = a.g, r = await a.ask('swap', { g: o.gems, coins: 1e9 }); assert.equal(r.error, undefined); assert.equal(r.coins, o.coins); await a.fresh(); assert.deepEqual([a.me.p.coins, a.g], [c0 + o.coins, g0 - o.gems]); } for (const g of [0, -20, 21, 1e9, '20', null, undefined, [20], 4000]) assert.ok((await a.ask('swap', { g })).error); assert.ok((await b.ask('swap', { g: 20 })).error); await b.fresh(); assert.equal(b.g, 0);
const same = { op: 'msg', c: a.c, b: 'memelot', m: [{ t: 'swap', id: 99, g: 20 }] }, g1 = a.g; await Promise.all([post(same), post(same), post(same)]); await a.fresh(); assert.equal(a.g, g1 - 20, 'le même envoi répété ne compte qu’une fois'); const c = await new P().in(); await Promise.all(Array.from({ length: 5 }, () => c.ask('swap', { g: 20 }))); await c.fresh(); assert.equal(c.g, 5);
const l = (await a.ask('trades')).list; assert.equal(l.filter((t) => t.k === 'swap').length, 7); assert.ok(l.some((t) => t.k === 'buy' && t.cents === 4999)); assert.ok(!(await c.ask('trades')).list.length); log('échanges : montants du serveur, envoi répété compté une fois, historique propre à chacun');

// ---- trop d'essais
let n = 0; for (; n < 14; n++) if ((await c.buy('d100')).error) break; assert.equal(n, 12); log('douze commandes par heure au plus');

// ---- joueurs en ligne
await nap(14000); for (const p of [a, b, c]) await p.open(); await a.beat(); assert.equal(a.o, 3); const a2 = Object.assign(new P(), { tk: a.tk }); await a2.open(); await a.beat(); assert.deepEqual([a.o, a2.o], [3, 3], 'deux appareils, un joueur'); await post({ op: 'msg', c: c.c, b: 'q1', m: [{ t: 'quick', id: 1, mode: 'duel' }] }); await nap(3500); await Promise.all([a.beat(), b.beat(), c.beat()]); await a.beat(); assert.equal(a.o, 3, 'le bot ne compte pas');
await post({ op: 'bye', c: b.c }); await a.beat(); assert.equal(a.o, 2, 'départ propre'); for (let k = 0; k < 14; k++) { await nap(1000); await a.beat(); } assert.equal(a.o, 1, 'coupure sans prévenir : retiré après 13 s'); log('compteur : comptes uniques, sans bots, départs retirés');
console.log('fin achats'); process.exit(0);
