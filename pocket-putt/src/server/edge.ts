/**
 * Le même serveur de jeu, sur Supabase Edge Functions. Il n'y a pas de processus permanent : chaque requête prend un verrou
 * dans Postgres, remet la « League » dans son dernier état, traite, puis enregistre dans la même transaction.
 *  - La base SQLite du jeu est un instantané (ppl.snaps) suivi d'un journal d'écritures (ppl.log). Une requête interrompue n'écrit rien.
 *  - Les clients envoient par HTTP et reçoivent par Supabase Realtime, sur un canal aléatoire propre à chaque connexion.
 *  - `wake` est l'heure du prochain événement (tir d'un bot, fin de manche) : un client connecté rappelle le serveur à ce moment.
 */
// @ts-nocheck : exécuté par Deno, avec des bases simulées
import postgres from 'postgres';
import initSqlJs from 'sql.js';
import wasm from 'sql.js/dist/sql-wasm.wasm';
import { League } from './league.ts';
import { NET } from '../shared/match.ts';
import { newVapid, send } from './push.ts';
import { shop } from './pay.ts';

NET.late = 130; NET.grace = 84;
const LOCK = 7_402_511, STALE = 13_000, SNAP = 150, BASE = '/putt', enc = new TextEncoder();
const pg = postgres(Deno.env.get('SUPABASE_DB_URL'), { max: 3, idle_timeout: 20, connect_timeout: 10, prepare: false, onnotice: () => {} });
const SQL = await initSqlJs({ wasmBinary: wasm });

/** SQLite en mémoire avec l'interface de Cloudflare ; retient les écritures de la requête. */
class Store {
  db; writes = []; cache = new Map();
  constructor(data) { this.db = new SQL.Database(data); }
  run(q, a) {
    if (!a.length && /;\s*\S/.test(q)) { this.db.exec(q); return []; }
    let s = this.cache.get(q); if (!s) { s = this.db.prepare(q); this.cache.set(q, s); }
    const rows = []; try { s.bind(a.map((x) => (x === undefined ? null : x))); while (s.step()) rows.push(s.getAsObject()); } finally { s.reset(); } return rows;
  }
  exec(q, ...a) { const rows = this.run(q, a); if (!/^\s*SELECT/i.test(q)) this.writes.push([q, a]); return { toArray: () => rows, one: () => { if (rows.length !== 1) throw new Error('une ligne attendue'); return rows[0]; } }; }
  snapshot() { for (const s of this.cache.values()) s.free(); this.cache.clear(); return this.db.export(); }
}
class Conn {
  readyState = 1; out = []; constructor(row) { Object.assign(this, row); this.seen = Number(row.seen); this.seq = Number(row.seq); }
  send(s) { this.out.push(s); } close() { this.readyState = 3; } deserializeAttachment() { return { uid: this.uid }; } serializeAttachment() {}
}
class EdgeLeague extends League {
  at = Infinity; silence = STALE;
  resume() {
    const m = this.ctx.mem; for (const c of this.ctx.conns) this.seen.set(c, c.seen); if (!m) return false;
    this.queue = m.queue; this.offAt = new Map(m.offAt); this.shown = new Map(m.shown); this.watch = new Map(m.watch ?? []); this.talks = new Map(m.talks ?? []); this.held = m.held ?? []; this.rung = new Map(m.rung ?? []); this.setConns(this.ctx.conns); this.fails = new Map(m.fails); for (const [id, l, q] of m.plans) { const r = this.runs.get(id); if (r) { r.decided = l; if (q) r.musing = q; } } for (const j of m.bg ?? []) if (this.tours.has(j.tour)) this.play(j); return true;
  }
  mem() { const old = Date.now() - 6e5; for (const [k, v] of this.offAt) if (v < old) this.offAt.delete(k); for (const [k, v] of this.fails) if (v.until < Date.now()) this.fails.delete(k); return { queue: this.queue, offAt: [...this.offAt], shown: [...this.shown], watch: [...this.watch], talks: [...this.talks], held: this.held, rung: [...this.rung], away: this.ctx.conns.filter((c) => c.readyState === 1 && this.hidden.has(c)).map((c) => c.id), fails: [...this.fails], bg: [...this.bg.values()].map(({ tour, stage, i, m, clock }) => ({ tour, stage, i, m, clock })), plans: [...this.runs].map(([id, r]) => [id, r.decided, r.musing]) }; }
  busy = false;
  arm(at, now) { this.at = at; this.busy = at <= now + 2; }
  /** Fait avancer la réflexion des bots. Un processus n'a que 2 s de calcul dans toute sa vie : plus il en a dépensé, plus il rend la main tôt, et le suivant reprend la réflexion notée dans `mem`. */
  kick(now) { const t0 = performance.now(), lim = Math.max(100, Math.min(500, 1200 - spent)); super.kick(now); while (this.busy && performance.now() - t0 < lim) super.kick(Date.now()); spent += performance.now() - t0; if (!this.runs.size && !this.queue.length && ![...this.tours.values()].some((t) => !t.done)) this.at = Infinity; }
  setConns(l) { this.ctx.conns = l; for (const c of l) { this.seen.set(c, c.seen); if (c.away) this.hidden.add(c); } }
}
const ctxOf = (store, conns, mem) => { const c = { storage: { sql: store }, conns, mem, wait: null, getWebSockets: (u) => c.conns.filter((w) => w.readyState === 1 && (!u || w.uid === u)), blockConcurrencyWhile: (f) => { c.wait = f(); }, acceptWebSocket() {} }; return c; };

let spent = 200; // calcul déjà dépensé par ce processus (ms, démarrage compris)
let conf = null, hot = null; // état gardé entre deux requêtes d'un même processus, valable seulement si `seq` n'a pas bougé
let turn = Promise.resolve();
const solo = (f) => { const p = turn.then(f, f); turn = p.catch(() => {}); return p; };

/** Exécute `work(league, connexions)` seul au monde, puis enregistre et diffuse. */
function locked(work) {
  return solo(async () => {
    try {
      return await pg.begin(async (tx) => {
        await tx`select pg_advisory_xact_lock(${LOCK})`;
        const st = (await tx`select seq, mem from ppl.state where id = 1`)[0], seq = Number(st.seq), conns = (await tx`select id, uid, seen, seq, bid from ppl.conns order by id`).map((r) => new Conn(r)), aw = new Set(st.mem?.away ?? []); for (const c of conns) c.away = aw.has(c.id);
        let store, league;
        if (hot && hot.seq === seq) { ({ store, league } = hot); league.setConns(conns); } else {
          if (hot && hot.seq < seq) { const l = await tx`select seq, data from ppl.log where seq > ${hot.seq} order by seq`; if (l.length === seq - hot.seq) { store = hot.store; for (const e of l) for (const [q, a] of e.data) store.run(q, a); } }
          if (!store) { const s = (await tx`select seq, data from ppl.snaps order by seq desc limit 1`)[0], from = s ? Number(s.seq) : 0; store = new Store(s?.data); for (const e of await tx`select data from ppl.log where seq > ${from} order by seq`) for (const [q, a] of e.data) store.run(q, a); }
          hot = null; store.writes = []; const ctx = ctxOf(store, conns, st.mem); league = new EdgeLeague(ctx, conf); await ctx.wait;
        }
        hot = null; league.outbox = []; const res = await work(league, conns, tx); for (const r of league.plaintes.splice(0)) await tx`insert into ppl.reports ${tx(r)}`; league.release(); const mem = league.mem(), all = league.ctx.conns, next = seq + 1;
        await tx`insert into ppl.log(seq, data) values(${next}, ${tx.json(store.writes)})`; store.writes = [];
        const wake = Number.isFinite(league.at) ? Math.round(league.at) : null; await tx`update ppl.state set seq = ${next}, mem = ${tx.json(mem)}, wake = ${wake} where id = 1`;
        if (next % SNAP === 0) { await tx`insert into ppl.snaps(seq, data) values(${next}, ${store.snapshot()})`; await tx`delete from ppl.snaps s where s.seq not in (select seq from ppl.snaps order by seq desc limit 3) and s.seq not in (select max(seq) from ppl.snaps where at > now() - interval '14 days' group by at::date)`; await tx`delete from ppl.log where seq <= (select min(seq) from (select seq from ppl.snaps order by seq desc limit 2) x) and (select count(*) from ppl.snaps) > 1`; }
        const open = all.filter((c) => c.readyState === 1), rank = open.map((c) => c.id).sort(), o = new Set(open.filter((c) => c.seen > Date.now() - STALE).map((c) => c.uid)).size; // `o` : vrais joueurs présents, un seul par compte
        for (const c of all) {
          if (c.readyState !== 1) { await tx`delete from ppl.conns where id = ${c.id}`; if (!c.fresh && c !== res.conn) await tx`select realtime.send(${tx.json({ gone: true })}, 'm', ${'ppl-' + c.id}, false)`; continue; }
          const q = c.seq; c.seq += c.out.length; const pack = { q, m: c.out.map((s) => JSON.parse(s)), w: wake, r: rank.indexOf(c.id), o }; c.out = [];
          if (c === res.conn) res.pack = pack; else if (pack.m.length) await tx`select realtime.send(${tx.json(pack)}, 'm', ${'ppl-' + c.id}, false)`;
          if (pack.m.length || c.dirty) await tx`insert into ppl.conns(id, uid, seen, seq, bid) values(${c.id}, ${c.uid}, ${c.seen}, ${c.seq}, ${c.bid ?? null}) on conflict (id) do update set seen = excluded.seen, seq = excluded.seq, bid = excluded.bid`; c.dirty = false;
        }
        res.keep = { seq: next, store, league }; res.pushes = league.outbox.splice(0); res.heldTo = league.held.length ? Math.max(...league.held.map((h) => h.at)) : 0; return res;
      }).then((r) => { hot = r.keep; later(r); return r; });
    } catch (e) { hot = null; throw e; }
  });
}
/** Une fois la requête enregistrée, et sans la faire attendre : envoi des notifications, puis second regard sur celles qui sont retenues. */
let due = 0;
function later({ pushes: out, heldTo: at }) {
  const bg = (p) => { const q = p.catch((e) => console.error('push', e)); globalThis.EdgeRuntime?.waitUntil?.(q); };
  if (out.length) bg((async () => { const v = { ...JSON.parse(conf.VAPID), sub: 'https://augustefoucard.fr' }, r = await Promise.all(out.map((p) => send(v, p))), dead = out.filter((_, i) => r[i] === 'dead'); if (dead.length) await locked(async (l) => { for (const { sub } of dead) l.sql.exec('DELETE FROM push WHERE ep=? AND k=?', sub.ep, sub.k); return {}; }); })());
  if (at && at > due) { due = at; bg(sleep(at - Date.now() + 200).then(() => locked(async () => ({})))); }
}
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, x-admin-key', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Max-Age': '86400' };
const reply = (b, t0, status = 200) => { const now = Date.now(); return new Response(JSON.stringify({ ...b, n: now, d: now - t0 }), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } }); };
/** Boutique : la page de retour est toujours celle du jeu, sur le site ou ses aperçus. */
const pageOf = (o) => (conf?.SHOP_PAGE ? conf.SHOP_PAGE : /^https:\/\/([a-z0-9-]+\.)?augustefoucard\.(fr|pages\.dev)$/.test(o ?? '') ? o + '/golf-7m2x9qk4vt8r/' : null);
const HOME = Deno.env.get('SUPABASE_URL') + '/functions/v1/pocket-putt/stripe'; let till = null;
const okId = (s) => typeof s === 'string' && /^[0-9a-f]{32}$/.test(s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

Deno.serve(async (req) => {
  const t0 = Date.now(); if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors }); if (req.method !== 'POST') return new Response('Not found', { status: 404, headers: { 'X-Robots-Tag': 'noindex' } });
  try {
    const raw = await req.text(), hook = new URL(req.url).pathname.endsWith('/stripe'); if (raw.length > (hook ? 400_000 : 60_000)) return reply({ error: 'Requête trop longue.' }, t0, 413); let b = {}; if (!hook) try { b = JSON.parse(raw || '{}'); } catch { return reply({ error: 'Requête invalide.' }, t0, 400); }
    if (!conf) { const c = Object.fromEntries((await pg`select k, v from ppl.conf`).map((r) => [r.k, r.v])); if (!Object.keys(c).length) return reply({ error: 'Configuration incomplète.' }, t0, 503); if (!c.VAPID) { await pg`insert into ppl.conf(k, v) values('VAPID', ${JSON.stringify(await newVapid())}) on conflict (k) do nothing`; c.VAPID = (await pg`select v from ppl.conf where k = 'VAPID'`)[0].v; } // une seule paire de clés, gardée pour toujours : en changer couperait tous les abonnements
      conf = { ...c, GAME_PATH: BASE, VAPID_PUB: JSON.parse(c.VAPID).pub }; }
    till ??= shop({ pg, locked, env: (k) => conf[k] ?? Deno.env.get(k), home: conf.SHOP_HOME ?? HOME, api: conf.STRIPE_API, page: pageOf });
    if (hook) { const s = await till.hook(raw, req.headers.get('stripe-signature')); return new Response(s === 200 ? 'ok' : 'refusé', { status: s }); }
    const op = String(b.op ?? ''), ip = (req.headers.get('x-forwarded-for') ?? 'local').split(',')[0].trim(), tk = typeof b.tk === 'string' && /^[0-9a-f]{64}$/.test(b.tk) ? b.tk : '';
    const inner = (path, body) => new Request('https://jeu' + BASE + '/api/' + path, { method: body ? 'POST' : 'GET', headers: { Cookie: 'pp=' + tk, 'CF-Connecting-IP': ip, 'X-Admin-Key': req.headers.get('x-admin-key') ?? '' }, ...(body ? { body: JSON.stringify(body) } : {}) });
    if (op === 'api') {
      const path = String(b.path); if (!/^(session|code|signup|login|recover|logout|photo|admin\/event)$/.test(path)) return reply({ error: 'Introuvable.' }, t0, 404);
      const { out, status, token } = await locked(async (l) => { const r = await l.fetch(inner(path, path === 'session' ? null : b.body ?? {})); return { out: await r.json(), status: r.status, token: /pp=([0-9a-f]{64})/.exec(r.headers.get('Set-Cookie') ?? '')?.[1] }; });
      return reply(token ? { ...out, tk: token } : out, t0, status);
    }
    if (op === 'controle') { await till.check(); return reply({ ok: true }, t0); }
    if (op === 'legal') return reply(await till.legal(), t0);
    if (!okId(b.c)) return reply({ error: 'Connexion invalide.' }, t0, 400);
    if (op === 'shop' || op === 'pay' || op === 'orders' || op === 'renounce') { const uid = (await pg`select uid from ppl.conns where id = ${b.c}`)[0]?.uid; if (!uid) return reply({ error: 'Connexion en cours…' }, t0); return reply(op === 'pay' ? await till.buy(uid, b, req.headers.get('origin')) : op === 'orders' ? await till.orders(uid) : op === 'renounce' ? await till.renounce(uid, b) : await till.state(uid), t0); }
    if (op === 'open') {
      const r = await locked(async (l) => {
        const uid = await l.session(inner('session')); if (!uid) return { denied: true };
        if (l.ctx.conns.some((c) => c.id === b.c)) return { gone: true }; // identifiant déjà servi : le client en tire un autre
        const now = Date.now(), old = l.ctx.conns.find((c) => c.id === b.old && c.uid === uid), c = new Conn({ id: b.c, uid, seen: now, seq: 0, bid: null }); c.fresh = c.dirty = true; if (b.h) l.hidden.add(c); if (old) old.readyState = 3;
        l.ctx.conns = [...l.ctx.conns, c]; l.seen.set(c, now); l.connected(uid, c); return { conn: c };
      });
      return reply(r.denied ? { denied: true } : r.gone ? { gone: true } : r.pack, t0);
    }
    if (op === 'beat' || op === 'tick') { // chemin court : la plupart du temps, il n'y a rien à faire
      if (op === 'tick') { const w = (await pg`select wake from ppl.state where id = 1`)[0]?.wake, ms = Number(w) - Date.now(); if (w !== null && ms > 0 && ms < 1500) await sleep(ms); }
      const now = Date.now(), r = (await pg`with me as (update ppl.conns set seen = ${now} where id = ${b.c} returning seq) select (select seq from me) as seq, (select wake from ppl.state where id = 1) as wake, exists(select 1 from ppl.conns where seen < ${now - STALE}) as stale, (select count(distinct uid)::int from ppl.conns where seen >= ${now - STALE} or id = ${b.c}) as o`)[0];
      if (r.seq === null) return reply({ gone: true }, t0); if (!r.stale && (r.wake === null || Number(r.wake) > now)) return reply({ q: Number(r.seq), m: [], w: r.wake === null ? null : Number(r.wake), o: r.o }, t0);
    } else if (op !== 'msg' && op !== 'bye' && op !== 'away') return reply({ error: 'Introuvable.' }, t0, 404);
    const r = await locked(async (l) => {
      const c = l.ctx.conns.find((x) => x.id === b.c); if (!c) return { gone: true }; const now = Date.now(); c.seen = now; c.dirty = true; l.seen.set(c, now);
      if (op === 'bye') { c.close(); l.gone(c); return { conn: c }; }
      if (op === 'msg') { if (b.b && c.bid === b.b) return { gone: true }; c.bid = String(b.b ?? '').slice(0, 24); for (const m of (Array.isArray(b.m) ? b.m : []).slice(0, 20)) await l.webSocketMessage(c, JSON.stringify(m)); }
      if (op === 'away') l.away(c, !!b.on, now);
      l.sweep(now); l.kick(now); return { conn: c };
    });
    return reply(r.gone ? { gone: true } : r.pack ?? {}, t0);
  } catch (e) { console.error(e); return reply({ error: 'Le serveur a eu un raté. Réessaie.', retry: true }, t0, 500); }
});
