import { cardOf, filmOf, highlights, valid, type Film } from '../shared/film.ts';
import { DurableObject } from 'cloudflare:workers';
import type { Env } from './worker.ts';
import { migrate } from './db.ts';
import * as auth from './auth.ts';
import { BALL, ballOf, BALLS, diffOf, POWERS, params, QUICK, STANDARD, statsOf, STATS, STD, TRAIN_ELO, type PowerId, type Stat, type StatLevels } from '../shared/data.ts';
import { ratingOf } from '../shared/ai.ts';
import { baseId, CLASSICS, COURSES as ALL } from '../shared/courses.ts';
import { activeEvent, advance, BUILTIN, checkEvent, courseOpen, EVENTS, matchPoints, poolAt, register, tourPoints, type EventDef } from '../shared/events.ts';
import { newMatch, pickCourses, playOut, ROUNDS, Runner, TEAM, teamOf, type Clock, type Match, type Mode, type Recent, type Slot, type Talk } from '../shared/match.ts';
import * as pr from '../shared/progress.ts';
import { VERSION } from '../shared/news.ts';
import { RIVAL, RIVALS } from '../shared/rivals.ts';
import type { BotCfg } from '../shared/ai.ts';

interface User { id: string; code: string; name: string; created: number; p: pr.Profile }
type Seat = { uid: string } | null;
/** Messagerie : longueur d'un message, et nombre gardé par conversation. */
const DM_LEN = 300, DM_KEEP = 300, TALK_LEN = 160, TALK_KEEP = 60;
interface Opts { bo: number; std: boolean; diff: number; /** niveau des bots : -1 = celui des joueurs, sinon un niveau de TRAIN_ELO */ lvl?: number; course: string | null; powers: boolean; size: number; team: number; /** compétition : adversaires choisis selon le classement, aucun réglage */ comp?: boolean; /** mode Mort (absent = actif) */ mort?: boolean; /** « event » : uniquement les parcours de l'événement en cours */ pool?: 'mix' | 'event' }
type Bot = BotCfg & { name: string };
interface Room { code: string; host: string; mode: Mode | 'tour'; kind: Match['kind']; opts: Opts; seats: Seat[]; ready: string[]; match: string | null; tour: string | null; ts: number }
interface Entry { name: string; uids: string[]; bots: Bot[] }
interface Pair { a: number; b: number; win: number; match: string | null; score: string }
interface Tour { id: string; room: string; size: number; team: number; diff: number; /** classement moyen des bots engagés */ r?: number; bo: number; entries: Entry[]; stages: Pair[][]; next: number; done: boolean; ts: number; ev?: string | null; /** joueurs prêts pour leur prochain match */ go?: string[] }
interface QEntry { mode: 'duel' | 'duo' | 'trio' | 'ffa'; uids: string[]; ts: number; room: string | null }
type Msg = Record<string, unknown>;
const SEATS: Record<Mode, number> = { solo: 1, duel: 2, duo: 4, trio: 6, ffa: 4 };
/** 3v3 : temps de recherche d'une autre équipe de joueurs avant de lancer contre des adversaires virtuels (ms). */
const TRIO_WAIT = 6000;
/** Un adversaire virtuel porte le cadre d'un joueur de son classement. */
/** Texte écrit par un joueur : sans caractères invisibles ni retours à la ligne, et de longueur limitée. */
const clean = (t: unknown, n: number) => String(t ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ').trim().slice(0, n);
/** Classement après une rencontre : lequel, variation, nouvelle valeur ; `x` : victoire exceptionnelle. */
interface Delta { l: string; d: number; r: number; x?: number }
const botPres = (r: number) => pr.PRESTIGE.filter((x) => r >= x.elo + 40).length;
const DAILY_TRIES = 3, MAX_CHESTS = 12, PHOTO_MAX = 26000, PHOTO_DAY = 12;
const shuffle = <T,>(a: T[]): T[] => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clampInt = (v: unknown, a: number, b: number, d: number) => { const n = Math.trunc(Number(v)); return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : d; };

/**
 * Le « clubhouse » : un unique objet durable qui fait autorité sur les comptes, les salons, les matchs et les classements.
 * Tout ce qui doit survivre est en SQLite ; les matchs en cours sont aussi enregistrés à chaque tir, donc un redémarrage ne les perd pas.
 */
export class League extends DurableObject<Env> {
  sql: SqlStorage;
  users = new Map<string, User>();
  rooms = new Map<string, Room>();
  tours = new Map<string, Tour>();
  runs = new Map<string, Runner>();
  bg = new Map<string, { tour: string; stage: number; i: number; m: Match; clock: Clock; g: Generator<void, Match> }>();
  queue: QEntry[] = [];
  dirty = new Set<string>();
  fails = new Map<string, { n: number; until: number }>();
  rate = new WeakMap<WebSocket, { t: number; n: number }>();
  /** Dernier signe de vie de chaque connexion et heure de départ de chaque joueur, pour des statuts fiables. */
  seen = new WeakMap<WebSocket, number>(); offAt = new Map<string, number>(); shown = new Map<string, string>();
  timer: ReturnType<typeof setTimeout> | null = null; timerAt = Infinity;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    ctx.blockConcurrencyWhile(async () => {
      migrate(this.sql);
      for (const r of this.sql.exec('SELECT id,start,end,data FROM events').toArray()) { const d = r.data ? (JSON.parse(r.data as string) as EventDef) : EVENTS.get(r.id as string); if (d) register({ ...d, start: r.start as number, end: r.end as number }); }
      for (const r of this.sql.exec('SELECT id,kind,data FROM live').toArray()) {
        const d = JSON.parse(r.data as string);
        if (r.kind === 'room') this.rooms.set(d.code, d); else if (r.kind === 'tour') this.tours.set(d.id, d); else this.runs.set(d.id, this.runner(d));
      }
      const now = Date.now();
      if (!this.resume()) for (const r of this.runs.values()) for (const s of r.m.slots) if (s.uid) r.presence(s.uid, this.online(s.uid), now);
      for (const t of this.tours.values()) if (!t.done && !t.next && t.stages.length) this.tourMatches(t, now); // matchs entre bots interrompus
      this.kick(now);
    });
  }

  // ================================================================ HTTP
  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url), base = this.env.GAME_PATH, path = url.pathname.slice(base.length + 5), origin = req.headers.get('Origin');
    if (origin && new URL(origin).host !== url.host) return this.json({ error: 'Origine refusée.' }, 403);
    const uid = await this.session(req);
    if (path === 'ws') {
      if (req.headers.get('Upgrade') !== 'websocket') return this.json({ error: 'WebSocket attendu.' }, 426);
      const [client, server] = Object.values(new WebSocketPair());
      if (!uid) { server.accept(); server.close(4001, 'session'); return new Response(null, { status: 101, webSocket: client }); }
      this.ctx.acceptWebSocket(server, [uid]); server.serializeAttachment({ uid });
      this.connected(uid, server);
      return new Response(null, { status: 101, webSocket: client });
    }
    if (path === 'session') return this.json({ ok: !!uid, now: Date.now(), events: this.eventList() });
    if (req.method !== 'POST') return this.json({ error: 'Introuvable.' }, 404);
    let b: Record<string, unknown>; try { b = await req.json(); } catch { return this.json({ error: 'Requête invalide.' }, 400); }
    const str = (k: string, n: number) => (typeof b[k] === 'string' ? (b[k] as string).trim().slice(0, n) : ''), ip = req.headers.get('CF-Connecting-IP') ?? 'local', now = Date.now();
    const blocked = (k: string, max = 8) => { const f = this.fails.get(k); return !!f && f.n >= max && f.until > now; };
    const fail = (k: string) => { const f = this.fails.get(k); this.fails.set(k, { n: f && f.until > now ? f.n + 1 : 1, until: now + 10 * 60e3 }); if (this.fails.size > 5000) this.fails.clear(); };
    if (path === 'admin/event') { // Réservé à l'administration : dates d'un événement, ou événement complet.
      const key = req.headers.get('X-Admin-Key') ?? ''; if (!this.env.ADMIN_KEY || blocked('a' + ip) || !(await auth.same(key, this.env.ADMIN_KEY))) { fail('a' + ip); return this.json({ error: 'Introuvable.' }, 404); }
      const known = EVENTS.get(str('id', 24)), def = (b.def ?? known) as EventDef | undefined; if (!def) return this.json({ error: 'Événement inconnu : envoie aussi « def ».' }, 400);
      const e: EventDef = { ...def, id: str('id', 24), start: Number(b.start ?? def.start), end: Number(b.end ?? def.end) }, bad = checkEvent(e); if (bad) return this.json({ error: bad }, 400);
      this.sql.exec('INSERT OR REPLACE INTO events VALUES(?,?,?,?)', e.id, e.start, e.end, BUILTIN.has(e.id) && !b.def ? null : JSON.stringify(e)); register(e); const m = JSON.stringify(this.eventMsg()); for (const w of this.ctx.getWebSockets()) try { w.send(m); } catch { /* fermé */ }
      return this.json({ ok: true, id: e.id, start: e.start, end: e.end });
    }
    const slow = () => this.json({ error: 'Trop d’essais. Réessaie dans dix minutes.' }, 429);
    if (path === 'code') return this.json({ ok: true }); // anciennes pages encore ouvertes, qui demandaient un code d'accès
    if (path === 'signup') { // inscription ouverte à tous : seul le nombre de comptes créés depuis une même connexion est limité
      if (blocked('c' + ip, 20)) return slow();
      const name = str('name', 40).replace(/\s+/g, ' '), pw = typeof b.pw === 'string' ? b.pw : '';
      if (!/^[\p{L}\p{N}][\p{L}\p{N} _.-]{1,12}[\p{L}\p{N}]$/u.test(name)) return this.json({ error: 'Pseudo : 3 à 14 lettres ou chiffres.' }, 400);
      if (pw.length < 6 || pw.length > 200) return this.json({ error: 'Mot de passe : 6 caractères minimum.' }, 400);
      const salt = auth.token(), rec = auth.code(12), hash = await auth.hashPw(pw, salt), rh = await auth.hashPw(rec, salt), id = auth.token().slice(0, 16);
      if (this.sql.exec('SELECT 1 FROM users WHERE lname=?', name.toLowerCase()).toArray().length) return this.json({ error: 'Ce pseudo est déjà pris.' }, 409);
      this.sql.exec('INSERT INTO users VALUES(?,?,?,?,?,?,?,?,?,?)', id, auth.code(6), name, name.toLowerCase(), hash, salt, rh, now, now, JSON.stringify({ ...pr.freshProfile(), news: VERSION })); fail('c' + ip);
      return this.login(id, { recovery: rec });
    }
    if (path === 'login' || path === 'recover') {
      const name = str('name', 40).replace(/\s+/g, ' ').toLowerCase(), k = 'l' + name;
      if (blocked(k) || blocked('i' + ip)) return slow();
      const u = this.sql.exec('SELECT id,pw,salt,rec FROM users WHERE lname=?', name).toArray()[0], given = path === 'login' ? (typeof b.pw === 'string' ? b.pw.slice(0, 200) : '') : str('rec', 40).toUpperCase().replace(/[^A-Z0-9]/g, '');
      const h = await auth.hashPw(given, (u?.salt as string) ?? 'x');
      if (!u || !(await auth.same(h, (path === 'login' ? u.pw : u.rec) as string))) { fail(k); fail('i' + ip); return this.json({ error: path === 'login' ? 'Pseudo ou mot de passe incorrect.' : 'Pseudo ou clé de secours incorrects.' }, 403); }
      if (path === 'recover') {
        const pw = typeof b.pw === 'string' ? b.pw : ''; if (pw.length < 6 || pw.length > 200) return this.json({ error: 'Mot de passe : 6 caractères minimum.' }, 400);
        const rec = auth.code(12); this.sql.exec('UPDATE users SET pw=?, rec=? WHERE id=?', await auth.hashPw(pw, u.salt as string), await auth.hashPw(rec, u.salt as string), u.id); this.sql.exec('DELETE FROM sessions WHERE uid=?', u.id);
        return this.login(u.id as string, { recovery: rec });
      }
      this.fails.delete(k); return this.login(u.id as string, {});
    }
    if (path === 'photo') { // photo de profil : une petite image carrée, préparée par le téléphone ; `data` nul = suppression
      if (!uid) return this.json({ error: 'Reconnecte-toi.' }, 401); const u = this.user(uid), d = b.data === null ? null : typeof b.data === 'string' ? b.data : '', day = pr.dayOf(now);
      if (d !== null && (d.length > PHOTO_MAX || !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(d))) return this.json({ error: 'Cette image ne peut pas être utilisée.' }, 400);
      const n = u.p.shots[0] === day ? u.p.shots[1] : 0; if (d !== null && n >= PHOTO_DAY) return this.json({ error: 'Trop de changements aujourd’hui. Réessaie demain.' }, 429);
      if (d === null) { this.sql.exec('DELETE FROM photos WHERE uid=?', uid); u.p.photo = 0; } else { this.sql.exec('INSERT OR REPLACE INTO photos VALUES(?,?,?)', uid, now, d); u.p.photo = now; u.p.shots = [day, n + 1]; }
      this.save(u); this.send(uid, this.me(uid)); this.tellFriends(uid); const r = this.roomOf(uid); if (r) this.pushRoom(r);
      const run = this.matchOf(uid); if (run) { const i = run.m.slots.findIndex((s) => s.uid === uid); run.m.slots[i].ph = u.p.photo; run.emit({ t: 'photo', s: i, ph: u.p.photo }); } this.kick(now);
      return this.json({ ok: true, v: u.p.photo });
    }
    if (path === 'logout') { const t = this.cookie(req); if (t) this.sql.exec('DELETE FROM sessions WHERE h=?', await auth.sha(t)); return this.json({ ok: true }, 200, `pp=; Path=${base}; Max-Age=0; HttpOnly; Secure; SameSite=Strict`); }
    return this.json({ error: 'Introuvable.' }, 404);
  }
  eventList(): Msg[] { return [...EVENTS.values()].map((e) => ({ id: e.id, start: e.start, end: e.end, ...(BUILTIN.has(e.id) ? {} : { def: e }) })); }
  eventMsg(): Msg { return { t: 'events', events: this.eventList(), now: Date.now() }; }
  json(b: unknown, status = 200, cookie?: string) { const h: Record<string, string> = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }; if (cookie) h['Set-Cookie'] = cookie; return new Response(JSON.stringify(b), { status, headers: h }); }
  cookie(req: Request) { return /(?:^|; )pp=([0-9a-f]{64})/.exec(req.headers.get('Cookie') ?? '')?.[1]; }
  async login(uid: string, extra: Msg) { const t = auth.token(); this.sql.exec('INSERT INTO sessions VALUES(?,?,?)', await auth.sha(t), uid, Date.now()); return this.json({ ok: true, ...extra }, 200, `pp=${t}; Path=${this.env.GAME_PATH}; Max-Age=34560000; HttpOnly; Secure; SameSite=Strict`); }
  async session(req: Request): Promise<string | null> { const t = this.cookie(req); return t ? ((this.sql.exec('SELECT uid FROM sessions WHERE h=?', await auth.sha(t)).toArray()[0]?.uid as string) ?? null) : null; }

  // ================================================================ joueurs
  user(id: string): User {
    let u = this.users.get(id);
    if (!u) { const r = this.sql.exec('SELECT id,code,name,created,data FROM users WHERE id=?', id).toArray()[0]; if (!r) throw new Error('Joueur introuvable.'); u = { id, code: r.code as string, name: r.name as string, created: r.created as number, p: pr.hydrate(JSON.parse(r.data as string)) }; this.users.set(id, u); }
    return u;
  }
  save(u: User) { this.sql.exec('UPDATE users SET data=?, seen=? WHERE id=?', JSON.stringify(u.p), Date.now(), u.id); }
  online(uid: string) { return this.ctx.getWebSockets(uid).some((w) => w.readyState === 1); }
  send(uid: string, m: Msg) { const s = JSON.stringify(m); for (const w of this.ctx.getWebSockets(uid)) try { w.send(s); } catch { /* fermé */ } }
  row(uid: string, l: pr.Ladder): pr.LadderRow {
    const cur = pr.seasonOf(Date.now()), r = this.sql.exec('SELECT * FROM ladders WHERE uid=? AND l=?', uid, l).toArray()[0];
    if (!r) return pr.freshRow();
    const o: pr.LadderRow = { rating: r.rating as number, peak: r.peak as number, w: r.w as number, l: r.x as number, streak: r.streak as number, best: r.best as number };
    if ((r.season as number) < cur) { // nouvelle saison : archive et récompense. Ni le classement ni le record ne bougent.
      const u = this.user(uid), past = u.p.seasons.filter((s) => s.ladder === l), w = o.w - past.reduce((a, s) => a + s.w, 0), x = o.l - past.reduce((a, s) => a + s.l, 0);
      if (w + x > 0) { u.p.seasons.unshift({ season: r.season as number, ladder: l, rating: o.rating, peak: o.peak, w, l: x }); const g = pr.noGains(); pr.grant(u.p, g, pr.seasonReward(o.rating)); this.save(u); this.send(uid, { t: 'season', ladder: l, season: r.season, rating: o.rating, gains: g }); }
      this.putRow(uid, l, o);
    }
    return o;
  }
  putRow(uid: string, l: pr.Ladder, o: pr.LadderRow) { this.sql.exec('INSERT OR REPLACE INTO ladders VALUES(?,?,?,?,?,?,?,?,?)', uid, l, pr.seasonOf(Date.now()), o.rating, o.peak, o.w, o.l, o.streak, o.best); }
  /** Prestige : record Elo tous classements confondus, et exploits. */
  prestige(uid: string): number { const u = this.user(uid), n = pr.checkPrestige(u.p, Math.max(...(Object.keys(pr.LADDERS) as pr.Ladder[]).map((l) => this.row(uid, l).peak))); if (n) this.save(u); return n; }
  me(uid: string): Msg {
    const u = this.user(uid), now = Date.now(); this.prestige(uid); if (pr.refreshMissions(u.p, now)) this.save(u);
    const ladders: Record<string, pr.LadderRow> = {}; for (const l of Object.keys(pr.LADDERS) as pr.Ladder[]) ladders[l] = this.row(uid, l);
    const s = pr.seasonOf(now); return { t: 'me', v: VERSION, id: uid, code: u.code, name: u.name, created: u.created, p: u.p, ladders, season: { n: s, end: pr.seasonEnd(s) }, loginReady: u.p.login.day !== pr.dayOf(now), now };
  }
  mini(uid: string) { const u = this.user(uid); return { uid, name: u.name, avatar: u.p.avatar, ...(u.p.photo ? { ph: u.p.photo } : {}), lvl: pr.levelOf(u.p.xp).lvl, title: u.p.title, ...(u.p.pres ? { pres: u.p.pres } : {}) }; }
  friends(uid: string): Msg {
    const rows = this.sql.exec('SELECT a,b,ok FROM friends WHERE a=? OR b=?', uid, uid).toArray(), list: Msg[] = [], asks: Msg[] = [], sent: Msg[] = [];
    for (const r of rows) { const o = (r.a === uid ? r.b : r.a) as string, m = this.mini(o); if (r.ok) list.push({ ...m, ...this.status(o), duel: this.row(o, 'duel').rating, duo: this.duo(uid, o).rating, last: this.lastWith(uid, o)?.mode ?? null, un: this.unread(uid, o), lm: (this.sql.exec('SELECT MAX(ts) AS t FROM dm WHERE k=?', [uid, o].sort().join('|')).one().t as number) ?? 0 }); else if (r.b === uid) asks.push(m); else sent.push(m); }
    const ord = ['free', 'room', 'play', 'off']; list.sort((a, b) => ord.indexOf(a.st as string) - ord.indexOf(b.st as string)); return { t: 'friends', list, asks, sent };
  }
  /** Messages non lus venant d'un ami. */
  unread(uid: string, f: string) { return this.sql.exec('SELECT COUNT(*) AS n FROM dm WHERE k=? AND b=? AND id>COALESCE((SELECT id FROM dmr WHERE uid=? AND f=?),0)', [uid, f].sort().join('|'), uid, uid, f).one().n as number; }
  read(uid: string, f: string, id: number) { const c = (this.sql.exec('SELECT id FROM dmr WHERE uid=? AND f=?', uid, f).toArray()[0]?.id as number) ?? 0; if (id > c) this.sql.exec('INSERT OR REPLACE INTO dmr VALUES(?,?,?)', uid, f, id); }
  friendIds(uid: string): string[] { return this.sql.exec('SELECT a,b FROM friends WHERE ok=1 AND (a=? OR b=?)', uid, uid).toArray().map((r) => (r.a === uid ? r.b : r.a) as string); }
  /** Statut réel : disponible, dans un salon (avec son code s'il reste une place), en partie, hors ligne. */
  status(uid: string): { st: 'free' | 'room' | 'play' | 'off'; code: string | null; mode: string | null; /** partie en cours, observable */ live?: boolean } {
    if (!this.online(uid)) return { st: 'off', code: null, mode: null }; const r = this.roomOf(uid), m = this.matchOf(uid);
    if (m || (r?.tour && !this.tours.get(r.tour)?.done)) return { st: 'play', code: null, mode: m?.m.mode ?? 'tour', live: !!m };
    return r ? { st: 'room', code: r.kind === 'friendly' && !r.match && this.free(r) ? r.code : null, mode: r.mode } : { st: 'free', code: null, mode: null };
  }
  lastWith(uid: string, f: string): { mode: Mode; bo: number; std: boolean; team: boolean } | null { const r = this.sql.exec('SELECT m.data FROM mp x JOIN mp y ON x.id=y.id JOIN matches m ON m.id=x.id WHERE x.uid=? AND y.uid=? ORDER BY x.ts DESC LIMIT 1', uid, f).toArray()[0]; if (!r) return null; const d = JSON.parse(r.data as string); return { mode: d.mode, bo: d.bo, std: d.std, team: !!d.comp }; }
  /** Prévient les amis dès qu'un statut change réellement. */
  presence() { const all = new Set(this.ctx.getWebSockets().map((w) => (w.deserializeAttachment() as { uid: string } | null)?.uid).filter((x): x is string => !!x)); for (const u of [...all, ...this.shown.keys()]) { const s = JSON.stringify(this.status(u)); if (this.shown.get(u) === s) continue; if (s.includes('"off"')) this.shown.delete(u); else this.shown.set(u, s); this.tellFriends(u); } }
  tellFriends(uid: string) { for (const f of this.friendIds(uid)) if (this.online(f)) this.send(f, this.friends(f)); }

  // ================================================================ connexions
  connected(uid: string, ws: WebSocket) {
    const now = Date.now(), first = this.ctx.getWebSockets(uid).filter((w) => w.readyState === 1).length < 2, off = this.offAt.get(uid); this.seen.set(ws, now); ws.send(JSON.stringify(this.eventMsg())); ws.send(JSON.stringify(this.me(uid))); ws.send(JSON.stringify(this.friends(uid)));
    const r = this.roomOf(uid); if (r) { ws.send(JSON.stringify(this.roomMsg(r))); this.pushRoom(r); }
    const m = this.matchOf(uid), w = this.runs.get(this.watch.get(uid)?.mid ?? ''); if (m) { m.presence(uid, true, now); ws.send(JSON.stringify({ t: 'match', m: this.view(m.m), now })); this.dirty.add(m.m.id); } else if (w) ws.send(JSON.stringify({ t: 'match', m: this.view(w.m), now }));
    // Une coupure réseau brève n'est pas une nouvelle arrivée : on n'annonce qu'après deux minutes d'absence.
    if (first && (!off || now - off > 120e3)) for (const f of this.friendIds(uid)) if (this.online(f)) this.send(f, { t: 'friendOn', who: this.mini(uid) });
    this.offAt.delete(uid); this.kick(now);
  }
  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    const now = Date.now(), uid = (ws.deserializeAttachment() as { uid: string }).uid; this.seen.set(ws, now);
    if (typeof raw !== 'string' || raw.length > 2000) return;
    const q = this.rate.get(ws) ?? { t: now, n: 0 }; if (now - q.t > 1000) { q.t = now; q.n = 0; } q.n++; this.rate.set(ws, q); if (q.n > 40) { if (q.n > 400) ws.close(4008, 'débit'); return; }
    let m: Msg; try { m = JSON.parse(raw); } catch { return; }
    if (m.t === 'bye') { ws.close(1000, 'bye'); this.gone(ws); return; }
    if (m.t === 'ping') { ws.send(JSON.stringify({ t: 'pong', c: m.c, now })); return; }
    if (!Object.hasOwn(this.ops, String(m.t))) return; const fn = this.ops[m.t as string];
    let re: Msg | string | null | void;
    try { re = fn.call(this, uid, m, now); } catch (e) { console.error(m.t, e); re = 'Erreur du serveur.'; }
    if (typeof re === 'string') ws.send(JSON.stringify({ t: 're', id: m.id, error: re })); else if (m.id !== undefined) ws.send(JSON.stringify({ t: 're', id: m.id, ...(re ?? {}) }));
    this.kick(now);
  }
  async webSocketClose(ws: WebSocket) { this.gone(ws); }
  async webSocketError(ws: WebSocket) { this.gone(ws); }
  gone(ws: WebSocket) {
    const uid = (ws.deserializeAttachment() as { uid: string } | null)?.uid; if (!uid || this.ctx.getWebSockets(uid).some((w) => w !== ws && w.readyState === 1)) return;
    const now = Date.now(); this.offAt.set(uid, now); this.queue = this.queue.filter((q) => { if (!q.uids.includes(uid)) return true; for (const o of q.uids) if (o !== uid) this.send(o, { t: 'queue', on: null }); return false; });
    this.matchOf(uid)?.presence(uid, false, now); const r = this.roomOf(uid); if (r) { r.ready = r.ready.filter((x) => x !== uid); this.pushRoom(r); }
    this.kick(now);
  }

  // ================================================================ salons
  roomOf(uid: string) { for (const r of this.rooms.values()) if (r.seats.some((s) => s?.uid === uid)) return r; return null; }
  matchOf(uid: string) { for (const r of this.runs.values()) if (r.m.slots.some((s) => s.uid === uid && !s.left)) return r; return null; }
  /** Reste-t-il une place à prendre ? En compétition, seule une équipe est composée de joueurs invités. */
  free(r: Room) { return r.opts.comp ? r.seats.filter((s) => s).length < (TEAM[r.mode] ?? 1) : r.seats.some((s) => !s); }
  roomMsg(r: Room): Msg { const h = r.seats.filter((s) => s) as { uid: string }[], t = r.tour ? this.tours.get(r.tour) : null; return { t: 'room', room: { ...r, seats: r.seats.map((s) => s && { ...this.mini(s.uid), on: this.online(s.uid) }), tour: t ? this.tourView(t) : null, duo: r.opts.comp && r.mode === 'trio' ? { elo: Math.round(h.reduce((a, x) => a + this.row(x.uid, 'trio').rating, 0) / Math.max(1, h.length)) } : r.opts.comp && r.mode === 'duo' && h.length === 2 ? { ...this.duo(h[0].uid, h[1].uid), elo: Math.round((this.row(h[0].uid, 'botduo').rating + this.row(h[1].uid, 'botduo').rating) / 2) } : null } }; }
  pushRoom(r: Room) { this.put('room', r.code, r); const m = this.roomMsg(r); for (const s of r.seats) if (s) this.send(s.uid, m); }
  put(kind: string, id: string, d: unknown) { this.sql.exec('INSERT OR REPLACE INTO live VALUES(?,?,?)', kind + id, kind, JSON.stringify(d)); }
  drop(kind: string, id: string) { this.sql.exec('DELETE FROM live WHERE id=?', kind + id); }
  leaveRoom(uid: string) {
    const r = this.roomOf(uid); if (!r) return;
    r.seats = r.seats.map((s) => (s?.uid === uid ? null : s)); r.ready = r.ready.filter((x) => x !== uid);
    this.queue = this.queue.filter((q) => { if (!q.uids.includes(uid)) return true; for (const o of q.uids) this.send(o, { t: 'queue', on: null }); return false; });
    const left = r.seats.filter((s) => s) as { uid: string }[];
    if (!left.length) { this.rooms.delete(r.code); this.drop('room', r.code); if (r.tour) { this.tours.delete(r.tour); this.drop('tour', r.tour); for (const [k, j] of this.bg) if (j.tour === r.tour) this.bg.delete(k); } } else { if (r.host === uid) r.host = left[0].uid; this.pushRoom(r); }
  }
  seatCount(mode: Room['mode'], o: Opts) { return mode === 'tour' ? o.size * o.team : SEATS[mode]; }
  options(m: Msg, mode: Room['mode'], cur?: Opts, training = false): Opts {
    const d: Opts = cur ?? { bo: ROUNDS, std: false, diff: 1, lvl: -1, course: null, powers: true, size: 8, team: 1 };
    const o: Opts = { bo: ROUNDS, std: typeof m.std === 'boolean' ? m.std : d.std, diff: d.diff, lvl: clampInt(m.lvl, -1, 6, d.lvl ?? -1), course: m.course === undefined ? d.course : courseOpen(String(m.course), Date.now(), training) ? (m.course as string) : null, mort: typeof m.mort === 'boolean' ? m.mort : d.mort ?? true, powers: typeof m.powers === 'boolean' ? m.powers : d.powers, size: Number(m.size ?? d.size) === 16 ? 16 : 8, team: Number(m.team ?? d.team) === 2 ? 2 : 1, pool: (m.pool ?? d.pool) === 'event' && activeEvent(Date.now()) ? 'event' : 'mix' };
    if (!training) o.lvl = -1; // le niveau ne se choisit qu'à l'entraînement
    if (mode === 'tour' && o.team === 2) o.size = 8;
    if (cur?.comp || m.comp === true) { const ev = o.pool === 'event'; Object.assign(o, { comp: true, std: false, powers: true, mort: true, course: ev ? o.course : null }); }
    return o;
  }
  /**
   * Annule une recherche, ou la partie qu'elle vient de trouver tant que le premier parcours n'a pas commencé.
   * La partie disparaît sans résultat : ni classement, ni statistique, ni récompense, pour personne. Une équipe adverse de vrais joueurs reprend sa place dans la file.
   */
  cancel(uid: string, now: number): string | null {
    this.queue = this.queue.filter((q) => { if (!q.uids.includes(uid)) return true; for (const o of q.uids) this.send(o, { t: 'queue', on: null }); return false; });
    const r = this.matchOf(uid), room = this.roomOf(uid);
    if (r) {
      const m = r.m; if (m.kind === 'tour' || m.kind === 'training' || m.kind === 'daily' || !(m.comp || m.kind === 'ranked')) return 'Cette partie ne vient pas d’une recherche.'; if (m.phase !== 'count' || m.round || now >= m.t0) return 'La partie a déjà commencé.';
      this.runs.delete(m.id); this.dirty.delete(m.id); this.talks.delete(m.id); this.drop('match', m.id);
      const team = m.slots.find((s) => s.uid === uid)!.team, live = m.slots.filter((s) => s.uid && !s.left), foes = live.filter((s) => s.team !== team).map((s) => s.uid!), msg = { t: 'void', mid: m.id, by: this.user(uid).name };
      for (const s of live) if (s.uid !== uid) this.send(s.uid!, msg); for (const u of this.eyes(m.id)) { this.watch.delete(u); this.send(u, msg); }
      if (room) { room.match = null; if (m.kind === 'ranked' || foes.length) for (const s of live) { this.leaveRoom(s.uid!); this.send(s.uid!, { t: 'room', room: null }); } else this.pushRoom(room); }
      const on = foes.filter((u) => this.online(u)); if (on.length && m.mode !== 'solo') { if (m.mode === 'ffa') for (const u of on) this.enqueue('ffa', [u], null, now); else this.enqueue(m.mode, on, null, now); }
    }
    const own = this.roomOf(uid); if (own && own.seats.filter((s) => s).length === 1) { this.leaveRoom(uid); this.send(uid, { t: 'room', room: null }); }
    return null;
  }
  makeRoom(uids: (string | null)[], mode: Room['mode'], kind: Match['kind'], opts: Opts): Room {
    for (const u of uids) if (u) this.leaveRoom(u);
    let code: string; do code = auth.code(4); while (this.rooms.has(code));
    const seats = Array.from({ length: this.seatCount(mode, opts) }, (_, i): Seat => (uids[i] ? { uid: uids[i]! } : null));
    const r: Room = { code, host: uids.find((u) => u)!, mode, kind, opts, seats, ready: [], match: null, tour: null, ts: Date.now() }; this.rooms.set(code, r); return r;
  }
  startRoom(r: Room, now: number): string | null {
    if (r.match || (r.tour && !this.tours.get(r.tour)?.done)) return 'La partie est déjà lancée.';
    if (r.opts.pool === 'event' && !activeEvent(now)) r.opts.pool = 'mix'; if (r.opts.course && !courseOpen(r.opts.course, now, r.kind === 'training')) r.opts.course = null;
    if (r.mode === 'tour') return this.startTour(r, now);
    const seats = r.seats, n = r.mode === 'solo' ? 1 : ROUNDS, used = new Set<string>();
    const hum = seats.filter((x) => x).map((x) => x!.uid), lv = this.level(hum, r.opts, r.mode), fixed = (r.opts.lvl ?? -1) >= 0, side = (i: number) => teamOf(r.mode, i), team = !!TEAM[r.mode], mates = new Set(team ? seats.flatMap((x, i) => (x ? [side(i)] : [])) : []), draws = [0, 1].map(() => (team ? pr.teamDraw(lv, TEAM[r.mode]!, Math.random) : []));
    // En équipe, chaque adversaire virtuel a son propre niveau, parfois très loin du nôtre. En 1v1, il reste proche.
    const slots = this.varied(seats.map((s, i) => this.slot(s ? s.uid : null, side(i), r.opts, s ? null : this.rival(fixed ? lv : !team ? lv + pr.spreadElo(Math.random) : mates.has(side(i)) ? pr.mateDraw(lv, r.mode === 'trio', Math.random) : draws[side(i)].pop()!, used, hum), this.ladderFor(r.kind, r.mode))), r.opts.std);
    const m = newMatch({ id: auth.token().slice(0, 12), room: r.code, mode: r.mode as Mode, kind: r.kind, ...(r.opts.comp ? { comp: true } : {}), mort: r.opts.mort !== false, std: r.opts.std, bo: n, slots, courses: r.kind === 'daily' ? [this.dailyCourse(now)] : pickCourses(n, r.opts.course, Math.random, poolAt(now, r.opts.pool === 'event'), slots.length) });
    r.match = m.id; r.ready = []; const run = this.runner(m); this.runs.set(m.id, run); this.pushRoom(r); m.first = this.opener(m); this.deal(m); run.startRound(now, 0); return null;
  }
  /** Qui commence : chacun son tour, d'une partie à l'autre. */
  private opener(m: Match): number | undefined {
    const n = m.wins.length; if (m.mode === 'solo') return undefined; const w = Array<number>(n).fill(0), hum = m.slots.filter((s) => s.uid);
    for (const s of hum) w[s.team] += this.user(s.uid!).p.led ? -1 : 1;
    const top = Math.max(...w), best = w.flatMap((x, k) => (x === top ? [k] : [])), team = best[Math.floor(Math.random() * best.length)];
    for (const s of hum) { const u = this.user(s.uid!); u.p.led = s.team === team; this.save(u); }
    return team + n * Math.floor(Math.random() * (m.slots.length / n));
  }
  /** Classement concerné par une rencontre. Les parties privées et l'entraînement montrent celui des bots sans jamais le modifier. */
  ladderFor(kind: Match['kind'], mode: Room['mode']): pr.Ladder { return mode === 'trio' ? 'trio' : kind === 'ranked' ? (mode as pr.Ladder) : kind === 'tour' ? 'tour' : mode === 'duo' ? 'botduo' : 'bots'; }
  /** Niveau visé pour les adversaires virtuels : le classement de ceux qui jouent, en moyenne d'équipe. Seul l'entraînement permet de le choisir. */
  level(uids: string[], o: Opts, mode: Room['mode']): number {
    if ((o.lvl ?? -1) >= 0) return TRAIN_ELO[o.lvl!]; if (!uids.length) return pr.START_ELO;
    const team = mode === 'duo' || (mode === 'tour' && o.team === 2), of = (u: string) => { const r = this.row(u, mode === 'trio' ? 'trio' : team ? 'botduo' : 'bots').rating; return mode === 'tour' ? Math.max(r, this.row(u, 'tour').rating) : r; };
    return uids.reduce((a, u) => a + of(u), 0) / uids.length;
  }
  /** Choisit un adversaire virtuel parmi les cinq plus proches du niveau visé, en évitant ceux que ces joueurs viennent de rencontrer. */
  rival(lv: number, used: Set<string>, humans: string[]): Bot {
    const seen = new Set(humans.flatMap((h) => this.last(h, 3).flatMap((d) => d.slots.map((s: { bot?: BotCfg }) => s.bot?.id)))), free = RIVALS.filter((q) => !used.has(q.id)).sort((a, b) => Math.abs(a.r - lv) - Math.abs(b.r - lv)).slice(0, 5), fresh = free.filter((q) => !seen.has(q.id)), q = (fresh.length ? fresh : free)[Math.floor(Math.random() * (fresh.length || free.length))];
    used.add(q.id); return { id: q.id, name: q.name, r: q.r, diff: diffOf(q.r), profile: q.profile };
  }
  last(uid: string, n: number) { return this.sql.exec('SELECT m.data FROM mp JOIN matches m ON m.id=mp.id WHERE mp.uid=? ORDER BY mp.ts DESC LIMIT ?', uid, n).toArray().map((r) => JSON.parse(r.data as string)); }
  /** Cinq derniers résultats d'un joueur : gagné ou perdu, score pour, score contre. */
  recent(uid: string): Recent[] { return this.last(uid, 5).map((d): Recent => { const s = d.slots.find((x: Slot) => x.uid === uid); return this.score(d, s.team, !s.quit); }); }
  /** Manches gagnées de part et d'autre, du point de vue d'une équipe ; pour les anciennes parties en une manche, les tirs joués. */
  score(d: { bo?: number; wins: number[]; winner: number; v?: number; results?: { teams: number[] }[] }, team: number, ok = true): Recent { if ((d.v ?? 2) > 2 && (d.bo ?? 1) < 2) { const n = d.wins.map((_, k) => d.results!.reduce((a, r) => a + (r.teams[k] ?? 0), 0)), o = n.filter((_, k) => k !== team); return [ok && d.winner === team ? 1 : 0, n[team], team === d.winner ? Math.min(...o) : n[d.winner] ?? Math.min(...o)]; } const o = d.wins.filter((_, k) => k !== team); return [ok && d.winner === team ? 1 : 0, d.wins[team], (team === d.winner ? Math.min : Math.max)(...o)]; }
  recentBot(id: string): Recent[] { return [...this.sql.exec('SELECT data FROM bm WHERE bot=? ORDER BY ts DESC LIMIT 5', id).toArray().map((r) => JSON.parse(r.data as string) as Recent).filter((r) => r[1] + r[2] < 4), ...(RIVAL.get(id)?.rec ?? [])].slice(0, 5); }
  /** Les adversaires virtuels ont eux aussi un historique : celui de leurs matchs réellement joués. */
  logBots(m: Match, now: number) { for (const s of m.slots) if (s.bot?.id) { this.sql.exec('INSERT INTO bm VALUES(?,?,?)', s.bot.id, now, JSON.stringify(this.score(m, s.team))); this.sql.exec('DELETE FROM bm WHERE bot=? AND ts<(SELECT MIN(ts) FROM (SELECT ts FROM bm WHERE bot=? ORDER BY ts DESC LIMIT 6))', s.bot.id, s.bot.id); } }
  /** Force et Précision affichées, et leur traduction physique : le même calcul pour un joueur et pour un adversaire virtuel. */
  force(st: StatLevels, ball?: string): Pick<Slot, 'st' | 'P'> { return { st, P: ball ? params(st, ballOf(ball).special) : STANDARD }; }
  /** Jamais deux fois la même balle dans une partie : un adversaire virtuel en sort alors une autre de sa collection. */
  varied(slots: Slot[], std: boolean): Slot[] {
    const used = new Set(slots.filter((s) => s.uid).map((s) => s.ball));
    return slots.map((s) => { if (s.uid) return s; const q = RIVAL.get(s.bot?.id ?? ''), own = [s.ball, ...(q?.balls ?? [])], rar = ballOf(s.ball).rar, id = own.find((b) => !used.has(b)) ?? BALLS.find((b) => b.rar === rar && !used.has(b.id))?.id ?? s.ball; used.add(id); return id === s.ball || !q ? s : { ...s, ball: id, ...this.force(std ? STD : statsOf(q.up, id, q.blvl), std ? undefined : id) }; });
  }
  slot(uid: string | null, team: number, o: Opts, bot: Bot | null, l: pr.Ladder = 'bots'): Slot {
    if (uid) { const u = this.user(uid), p = u.p; return { uid, name: u.name, avatar: p.avatar, ...(p.photo ? { ph: p.photo } : {}), victory: p.victory, ball: p.skin || p.ball, lvl: p.balls[p.ball]?.lvl ?? 1, team, rk: this.row(uid, 'bots').rating, gr: this.row(uid, l).rating, pl: pr.levelOf(p.xp).lvl, title: p.title, ...(p.pres ? { pres: p.pres } : {}), rec: this.recent(uid), ...this.force(o.std ? STD : statsOf(p.up, p.ball, p.balls[p.ball]?.lvl ?? 1), o.std ? undefined : p.ball), powers: o.powers ? p.powers : [], ...(this.online(uid) ? {} : { away: Date.now() }) }; }
    // Un adversaire virtuel n'a que les cartes d'un joueur de son niveau.
    const b = bot!, q = RIVAL.get(b.id ?? '') ?? RIVALS.reduce((x, y) => (Math.abs(y.r - ratingOf(b)) < Math.abs(x.r - ratingOf(b)) ? y : x)), own = (['impulsion', 'protection', 'huile', 'assistance', 'bouclier', 'rebond', 'repulsion', 'incoulable', 'assassin', 'fantome', 'belier', 'echange', 'invincible', 'confusion'] as PowerId[]).filter((id) => POWERS[id].lvl <= q.lvl), pw: PowerId[] = own.length > 1 ? shuffle(own) : [...own, 'ancrage', 'prisme'], titles = Object.entries(pr.TITLES).filter(([k]) => Number(k) <= q.lvl);
    return { uid: null, name: b.name, avatar: q.avatar, ball: q.ball, lvl: q.blvl, team, gr: ratingOf(b), pl: q.lvl, title: titles.at(-1)?.[1] ?? 'Apprenti', rec: this.recentBot(q.id), ...(botPres(q.r) ? { pres: botPres(q.r) } : {}), bot: { diff: b.diff, profile: b.profile, r: b.r, id: q.id }, ...this.force(o.std ? STD : statsOf(q.up, q.ball, q.blvl), o.std ? undefined : q.ball), powers: o.powers ? pw.slice(0, 2) : [] };
  }

  /** Chacun entre avec ses cartes. À l'entraînement, elles ne se dépensent pas. Un adversaire virtuel en a peu, et rarement les plus rares. */
  deal(m: Match) {
    if (m.kind !== 'training') for (const s of m.slots) if (s.powers.length) s.have = s.powers.map((id) => (s.uid ? this.user(s.uid).p.stock[id] ?? 0 : Math.random() < [0.95, 0.85, 0.6, 0.35][POWERS[id].rar] ? [3, 2, 2, 1][POWERS[id].rar] : 0));
  }

  // ================================================================ matchs
  runner(m: Match): Runner {
    return new Runner(m, Math.random, (msg) => {
      this.dirty.add(m.id); const now = Date.now();
      // Nouvelle partie : ses joueurs n'observent plus rien, et ceux qui suivent l'un d'eux d'un tour de tournoi à l'autre le retrouvent ici.
      if (msg.t === 'match') { for (const s of m.slots) if (s.uid) this.unwatch(s.uid); for (const w of this.watch.values()) if (w.mid !== m.id && !this.runs.has(w.mid) && m.slots.some((s) => s.uid === w.f && !s.left)) w.mid = m.id; msg = { ...msg, m: this.view(m) }; }
      const all = { ...msg, mid: m.id, now }; for (const s of m.slots) if (s.uid && !s.left) this.send(s.uid, all); for (const u of this.eyes(m.id)) this.send(u, all);
    });
  }
  // --- spectateurs : ils reçoivent les mêmes messages que les joueurs, et aucune de leurs actions ne vise la partie (matchOf ne les connaît pas)
  watch = new Map<string, { /** ami suivi */ f: string; /** partie observée */ mid: string }>();
  eyes(mid: string) { return [...this.watch].filter(([, w]) => w.mid === mid).map(([u]) => u); }
  view(m: Match): Match { return { ...m, film: undefined, eyes: this.eyes(m.id).length, crowd: this.eyes(m.id).slice(0, 8).map((u) => this.mini(u)), talk: this.talks.get(m.id) ?? [] }; }
  // --- conversation de la partie : joueurs et spectateurs, le temps de la partie. Elle ne touche jamais à la partie elle-même, ni à ses chronomètres.
  talks = new Map<string, Talk[]>();
  /** Ajoute un message et l'envoie à tous ceux qui jouent ou regardent. */
  tell(m: Match, uid: string, txt: string, now: number) {
    const s = m.slots.find((q) => q.uid === uid && !q.left), l = this.talks.get(m.id) ?? [], d: Talk = { id: (l.at(-1)?.id ?? 0) + 1, uid, name: this.user(uid).name, ...(s ? { team: s.team } : {}), ts: now, txt };
    this.talks.set(m.id, [...l, d].slice(-TALK_KEEP)); for (const q of m.slots) if (q.uid && !q.left) this.send(q.uid, { t: 'talk', mid: m.id, d }); for (const u of this.eyes(m.id)) this.send(u, { t: 'talk', mid: m.id, d });
  }
  chatty(m: Match, uid: string, now: number) { return (this.talks.get(m.id) ?? []).filter((d) => d.uid === uid && now - d.ts < 10e3).length >= 6; }
  unwatch(uid: string) { const w = this.watch.get(uid); if (!w) return; this.watch.delete(uid); this.tellEyes(w.mid); }
  tellEyes(mid: string) { const r = this.runs.get(mid); if (!r) return; const l = this.eyes(mid), msg = { t: 'eyes', n: l.length, who: l.slice(0, 8).map((u) => this.mini(u)), mid }; for (const s of r.m.slots) if (s.uid && !s.left) this.send(s.uid, msg); for (const u of l) this.send(u, msg); }
  /** Cœur temporel : applique ce qui est échu, fait réfléchir les bots par petites tranches, puis se reprogramme. */
  kick(now: number) {
    let wake = Infinity, busy = false;
    // D'abord ce qui peut créer des parties : elles doivent être jouées, enregistrées et programmées dans ce même passage.
    const nudge = now - this.nudged > 5000; if (nudge) this.nudged = now; for (const t of [...this.tours.values()]) if (!t.done && t.next && now >= t.next) this.tourStage(t, now); else if (nudge && !t.done && !t.next && t.stages.length) this.tourMatches(t, now, true); this.matchmake(now);
    for (const [id, r] of [...this.runs]) {
      r.advance(now);
      if (r.m.phase === 'done') { this.runs.delete(id); this.dirty.delete(id); this.talks.delete(id); this.drop('match', id); this.finish(r.m, now); continue; }
      let k = 0; if (r.work(() => k++ >= 10, now)) busy = true;
      wake = Math.min(wake, r.nextWake(now));
    }
    for (const id of this.dirty) { const r = this.runs.get(id); if (r) this.put('match', id, r.m); } this.dirty.clear();
    const job = this.bg.entries().next().value;
    if (job) { const [id, j] = job; for (let k = 0; k < 10; k++) { const s = j.g.next(); if (s.done) { this.bg.delete(id); this.logBots(s.value, now); this.tourResult(j.tour, j.stage, j.i, s.value, now); break; } } busy = true; }
    for (const t of this.tours.values()) if (!t.done && t.next) wake = Math.min(wake, t.next);
    if (now - this.swept > 8000) this.sweep(now); this.presence(); if (this.ctx.getWebSockets().length) wake = Math.min(wake, now + 10000);
    if (this.queue.length) wake = Math.min(wake, now + (this.queue.some((q) => q.mode === 'trio') ? 1500 : 5000));
    this.arm(busy ? now + 2 : wake, now);
  }
  /** Hébergement sans processus permanent : reprend ici l'état volatil (voir edge.ts). */
  resume(): boolean { return false; }
  arm(at: number, now: number) {
    if (this.timer) clearTimeout(this.timer); this.timer = null;
    if (at < Infinity) this.timer = setTimeout(() => { this.timer = null; this.kick(Date.now()); }, Math.max(1, Math.min(at - now, 60000)));
  }
  /** Un téléphone éteint ou sans réseau ne ferme pas toujours sa connexion : sans signe de vie pendant 25 s, il est hors ligne. */
  swept = 0; silence = 25000;
  sweep(now: number) { this.swept = now; for (const w of this.ctx.getWebSockets()) { const s = this.seen.get(w); if (s === undefined) this.seen.set(w, now); else if (now - s > this.silence && w.readyState === 1) { w.close(4000, 'silence'); this.gone(w); } } for (const u of [...this.watch.keys()]) if (!this.online(u) && now - (this.offAt.get(u) ?? 0) > 120e3) this.unwatch(u); }
  addEv(e: EventDef, uid: string, pts: number, won: boolean, n: number, now: number) { if (pts > 0) this.sql.exec('INSERT INTO evpts VALUES(?,?,?,?,?,?) ON CONFLICT(ev,uid) DO UPDATE SET pts=pts+excluded.pts,w=w+excluded.w,n=n+excluded.n,ts=excluded.ts', e.id, uid, pts, won ? 1 : 0, n, now); }
  /** Range le replay d'une rencontre et ses plus beaux coups : dix rencontres et dix coups par joueur, jamais plus. Une panne ici ne touche ni au classement ni aux gains. */
  shelve(uid: string, m: Match, i: number, now: number) {
    try {
      const f = filmOf(m, i, now), add = (id: string, kind: number, score: number, d: Film) => this.sql.exec('INSERT OR REPLACE INTO films VALUES(?,?,?,?,?,?)', id, uid, kind, score, now, JSON.stringify(d));
      add(`${m.id}.${i}`, 0, 0, f); highlights(f, i).slice(0, 2).forEach((h, k) => add(`${m.id}.${i}.${k}`, 1, h.score, h.film));
      this.sql.exec('DELETE FROM films WHERE uid=? AND kind=0 AND id NOT IN (SELECT id FROM films WHERE uid=? AND kind=0 ORDER BY ts DESC LIMIT 10)', uid, uid); this.sql.exec('DELETE FROM films WHERE uid=? AND kind=1 AND id NOT IN (SELECT id FROM films WHERE uid=? AND kind=1 ORDER BY score DESC,ts DESC LIMIT 10)', uid, uid);
    } catch (e) { console.error('replay', e); }
  }
  finish(m: Match, now: number) {
    const humans = m.slots.map((s, i) => ({ s, i })).filter((x) => x.s.uid), room = this.rooms.get(m.room), real = humans.length > 1;
    const deltas: Record<string, Delta> = {}, gains: Record<string, pr.Gains> = {}, played = m.kind !== 'training' && m.kind !== 'daily';
    // Le classement n'évolue qu'ici, une fois la rencontre entière terminée : jamais après une manche.
    if (m.kind === 'ranked' && m.mode !== 'trio') this.rank(m, deltas);
    else if ((m.comp || m.kind === 'tour' || m.kind === 'ranked') && m.wins.length === 2) this.rateBots(m, deltas);
    if (played && m.mode === 'duo') for (const t of [0, 1]) { const q = humans.filter((x) => x.s.team === t); if (q.length === 2 && m.kind !== 'ranked') { const p = this.pair(q[0].s.uid!, q[1].s.uid!); if (m.winner === t) p.cw++; else p.cx++; this.putPair(p); } }
    for (const { s, i } of humans) {
      const u = this.user(s.uid!), p = u.p, g = pr.noGains(), won = m.winner === s.team, quit = !!s.left || !!s.relay; gains[u.id] = g;
      s.have?.forEach((n, k) => { const id = s.powers[k], z = n - (m.balls[i].left?.[k] ?? n); if (z > 0) p.stock[id] = Math.max(0, (p.stock[id] ?? 0) - z); });
      const mine = m.results.map((r) => r.order.find((o) => o.s === i)!).filter((o) => o), fins = mine.filter((o) => o.t !== null), pen = mine.reduce((a, o) => a + o.pen, 0);
      if (!quit) m.results.forEach((r) => { const o = r.order.find((q) => q.s === i); if (o?.t != null) { const c = baseId(r.course), b = p.best[c]; p.best[c] = { t: m.mode === 'solo' ? Math.min(b?.t ?? 1e9, o.t) : b?.t ?? 1e9, s: Math.min(b?.s ?? 1e9, o.shots) }; } });
      if (m.kind === 'daily') this.dailyDone(u, fins[0], g, now);
      if (played) {
        p.tot.games++; if (won && !quit) { p.tot.wins++; p.tot.streak = Math.max(1, p.tot.streak + 1); p.tot.best = Math.max(p.tot.best, p.tot.streak); } else { p.tot.losses++; p.tot.streak = 0; } if (quit) p.tot.quits++;
        p.tot.rounds += mine.length; p.tot.fins += fins.length; p.tot.shots += fins.reduce((a, o) => a + o.shots, 0); p.tot.water += pen; p.tot.bounces += m.balls[i].bounces; const hio = fins.filter((o) => o.shots === 1).length; p.tot.hio += hio;
        const mates = humans.filter((x) => x.i !== i && x.s.team === s.team); if (mates.length) p.tot.duo++; for (const x of mates) { const q = (p.partners[x.s.uid!] ??= { name: x.s.name, n: 0, w: 0 }); q.name = x.s.name; q.n++; if (won) q.w++; }
        if (!quit) {
          const bots = m.slots.filter((o) => o.team !== s.team && o.bot), k = (bots.length ? 0.75 + 0.16 * bots[0].bot!.diff : 1.3) * (m.mode === 'trio' ? 1.35 : 1), place = m.mode === 'ffa' ? m.place?.[s.team] ?? 3 : won ? 0 : 3;
          pr.grant(p, g, { xp: Math.round((18 + [32, 16, 8, 0][place] + 5 * fins.length + 20 * hio + (real ? 12 : 0)) * k), coins: Math.round((14 + [30, 15, 8, 0][place] + 4 * fins.length + 15 * hio) * k), chest: won && p.chests.length < MAX_CHESTS && Math.random() < (m.bo > 1 ? 0.6 : 0.35) ? pr.dropChest(Math.random) : undefined });
          // Butin d'équipe : un coffre de cuivre toutes les trois victoires en 3v3 classé.
          if (m.mode === 'trio' && won && (m.comp || m.kind === 'ranked') && ++p.crew >= pr.CREW) { p.crew = 0; if (p.chests.length < MAX_CHESTS) pr.grant(p, g, { chest: 2 }); else pr.grant(p, g, { gems: 5 }); }
          pr.track(p, now, { play: 1, trio: m.mode === 'trio' ? 1 : 0, trioWin: m.mode === 'trio' && won ? 1 : 0, win: won ? 1 : 0, fin: fins.length, bounce: m.balls[i].bounces, friend: real ? 1 : 0, power: m.balls[i].used, under: fins.filter((o) => o.shots <= 2).length });
          const e = activeEvent(Math.min(now, m.t0)); if (e) { const pts = matchPoints(e, m, i), snowy = pts > 0 || m.results.some((r) => baseId(r.course) === 'lac'); advance(e, p, g, pts, { evwin: won && snowy ? 1 : 0, duowin: won && m.mode === 'duo' ? 1 : 0, hio }); this.addEv(e, u.id, pts, won, 1, now); g.ev = pts; }
        }
      }
      pr.checkAch(p, g, now); this.save(u);
    }
    const sum = { id: m.id, ts: now, mode: m.mode, kind: m.kind, std: m.std, bo: m.bo, comp: !!m.comp, wins: m.wins, winner: m.winner, results: m.results, v: 4, mort: !!m.mort, place: m.place ?? null, tie: m.tie ?? null, slots: m.slots.map((s) => ({ uid: s.uid, name: s.name, avatar: s.avatar, ...(s.ph ? { ph: s.ph } : {}), ball: s.ball, team: s.team, pl: s.pl, gr: s.gr, victory: s.victory ?? null, bot: s.bot ?? null, quit: !!s.uid && (!!s.left || !!s.relay) })), deltas };
    if (played) this.logBots(m, now);
    if (played && humans.length) { this.sql.exec('INSERT OR REPLACE INTO matches VALUES(?,?,?)', m.id, now, JSON.stringify(sum)); for (const { s } of humans) this.sql.exec('INSERT OR REPLACE INTO mp VALUES(?,?,?)', s.uid!, m.id, now); }
    if (played && m.film?.length && m.mode !== 'solo') for (const { s, i } of humans) this.shelve(s.uid!, m, i, now);
    for (const { s } of humans) { const n = this.prestige(s.uid!); if (n && gains[s.uid!]) gains[s.uid!].pres = n; }
    for (const { s } of humans) { if (!s.left) this.send(s.uid!, { t: 'end', sum, gains: gains[s.uid!], tour: m.tour ?? null }); this.send(s.uid!, this.me(s.uid!)); }
    if (m.tour) { const t = this.tours.get(m.tour); if (t) { const st = t.stages.length - 1, i = t.stages[st].findIndex((p) => p.match === m.id); if (i >= 0) this.tourResult(t.id, st, i, m, now); } }
    for (const u of this.eyes(m.id)) { const w = this.watch.get(u)!, t = m.tour ? this.tours.get(m.tour) : null, more = !!t && !t.done && m.slots.some((s) => s.uid === w.f && !s.left && s.team === m.winner); if (!more) this.watch.delete(u); this.send(u, { t: 'wend', sum, more }); }
    if (!m.tour && room) { room.match = null; if (room.kind === 'ranked') { room.kind = 'friendly'; room.opts.std = room.mode !== 'trio'; } if (room.kind === 'daily') { this.rooms.delete(room.code); this.drop('room', room.code); for (const s of room.seats) if (s) this.send(s.uid, { t: 'room', room: null }); } else this.pushRoom(room); }
  }
  /** Elo contre des adversaires virtuels et en tournoi. En équipe, on compare les moyennes, puis chacun gagne ou perd selon son propre facteur K. */
  rateBots(m: Match, out: Record<string, Delta>) {
    const l = this.ladderFor(m.kind, m.mode), rows = m.slots.map((s) => (s.uid ? this.row(s.uid, l) : null)), rat = m.slots.map((s, i) => rows[i]?.rating ?? (s.bot ? ratingOf(s.bot) : pr.START_ELO));
    const avg = (t: number) => { const q = rat.filter((_, i) => m.slots[i].team === t); return pr.teamElo(q); }, team = pr.TEAM_K[l === 'trio' ? 'trio' : l === 'botduo' ? 'duo' : ''], side = [avg(0), avg(1)];
    m.slots.forEach((s, i) => { const r = rows[i]; if (!r) return; const won = m.winner === s.team && !s.left && !s.relay, d = pr.eloDelta(side[s.team], side[1 - s.team], won ? 1 : 0, team ?? pr.kFactor(r.w + r.l)), was = r.rating; pr.applyRow(r, d, won); this.putRow(s.uid!, l, r); out[s.uid!] = { l, d: r.rating - was, r: r.rating, ...(team && won && pr.upset(side[s.team], side[1 - s.team]) ? { x: 1 } : {}) }; });
    // Deux amis ensemble : leur duo garde aussi son propre classement.
    if (l === 'botduo') for (const t of [0, 1]) { const q = m.slots.filter((s) => s.team === t && s.uid); if (q.length !== 2) continue; const p = this.duo(q[0].uid!, q[1].uid!), won = m.winner === t; pr.applyRow(p, pr.eloDelta(p.rating, side[1 - t], won ? 1 : 0, pr.TEAM_K.duo), won); this.putDuo(p); }
  }
  /** Elo entre humains uniquement. Un joueur parti ou remplacé par un bot perd le match. */
  rank(m: Match, out: Record<string, Delta>) {
    const l = m.mode as 'duel' | 'duo' | 'ffa', quit = (s: Slot) => !!s.left || !!s.relay, ids = m.slots.map((s) => s.uid!);
    const since = Date.now() - 864e5, again = this.sql.exec('SELECT COUNT(*) AS n FROM mp x JOIN mp y ON x.id=y.id JOIN matches g ON g.id=x.id WHERE x.uid=? AND y.uid=? AND x.ts>? AND json_extract(g.data,\'$.kind\')=\'ranked\'', ids[0], ids[ids.length - 1], since).one().n as number, damp = Math.pow(0.8, Math.max(0, again - 5));
    const rows = m.slots.map((s) => this.row(s.uid!, l)), rat = rows.map((r) => r.rating), avg = (t: number) => { const q = m.slots.map((s, i) => [s.team, rat[i]]).filter((x) => x[0] === t).map((x) => x[1]); return pr.teamElo(q); };
    m.slots.forEach((s, i) => {
      const k = (l === 'duo' ? pr.TEAM_K.duo : pr.kFactor(rows[i].w + rows[i].l)) * damp, was = rat[i]; let d = 0, won = m.winner === s.team;
      if (l === 'ffa') m.slots.forEach((o, j) => { if (j !== i) d += pr.eloDelta(rat[i], rat[j], quit(s) ? 0 : quit(o) ? 1 : (m.place?.[i] ?? 0) < (m.place?.[j] ?? 0) ? 1 : m.place?.[i] === m.place?.[j] ? 0.5 : 0, k / 3); });
      else { const oppQuit = m.slots.filter((o) => o.team !== s.team).every(quit); if (quit(s)) won = false; else if (oppQuit) won = true; d = pr.eloDelta(avg(s.team), avg(1 - s.team), won ? 1 : 0, k); }
      pr.applyRow(rows[i], d, won); this.putRow(s.uid!, l, rows[i]); out[s.uid!] = { l, d: rows[i].rating - was, r: rows[i].rating, ...(l === 'duo' && won && pr.upset(avg(s.team), avg(1 - s.team)) ? { x: 1 } : {}) };
    });
    if (l === 'duo') { const ps = [0, 1].map((t) => { const q = m.slots.filter((s) => s.team === t); return this.pair(q[0].uid!, q[1].uid!); }), r0 = ps.map((p) => p.rating); ps.forEach((p, t) => { const won = m.winner === t; p.rating += pr.eloDelta(r0[t], r0[1 - t], won ? 1 : 0, pr.TEAM_K.duo); p.peak = Math.max(p.peak, p.rating); if (won) p.w++; else p.x++; this.putPair(p); }); }
  }
  pair(x: string, y: string) { const [a, b] = [x, y].sort(), r = this.sql.exec('SELECT * FROM pairs WHERE k=?', a + b).toArray()[0]; return r ? (r as unknown as { k: string; a: string; b: string; rating: number; peak: number; w: number; x: number; cw: number; cx: number }) : { k: a + b, a, b, rating: 1000, peak: 1000, w: 0, x: 0, cw: 0, cx: 0 }; }
  /** Classement d'un duo d'amis contre les adversaires virtuels. Permanent : il ne repart pas à zéro à chaque saison. */
  duo(x: string, y: string): pr.LadderRow & { k: string; a: string; b: string } { const [a, b] = [x, y].sort(), r = this.sql.exec('SELECT * FROM duos WHERE k=?', a + b).toArray()[0] as unknown as { rating: number; peak: number; w: number; x: number; streak: number; best: number } | undefined; return { k: a + b, a, b, ...(r ? { rating: r.rating, peak: r.peak, w: r.w, l: r.x, streak: r.streak, best: r.best } : pr.freshRow()) }; }
  putDuo(p: ReturnType<League['duo']>) { this.sql.exec('INSERT OR REPLACE INTO duos VALUES(?,?,?,?,?,?,?,?,?)', p.k, p.a, p.b, p.rating, p.peak, p.w, p.l, p.streak, p.best); }
  putPair(p: ReturnType<League['pair']>) { this.sql.exec('INSERT OR REPLACE INTO pairs VALUES(?,?,?,?,?,?,?,?,?)', p.k, p.a, p.b, p.rating, p.peak, p.w, p.x, p.cw, p.cx); }

  /** 3v3 classé : on cherche d'abord une autre équipe de joueurs, puis des adversaires virtuels prennent les places libres. */
  matchTrio(now: number) {
    for (;;) {
      const q = this.queue.filter((e) => e.mode === 'trio' && e.uids.every((u) => this.online(u) && !this.matchOf(u))).sort((a, b) => a.ts - b.ts), e = q[0]; if (!e) return;
      const rate = (x: QEntry) => x.uids.reduce((a, u) => a + this.row(u, 'trio').rating, 0) / x.uids.length, near = q.slice(1).sort((a, b) => Math.abs(rate(a) - rate(e)) - Math.abs(rate(b) - rate(e))), used = [e], a = [...e.uids], b: string[] = [];
      if (near.length) { used.push(near[0]); b.push(...near[0].uids); for (const x of near.slice(1)) { const t = [a, b].sort((x, y) => x.length - y.length).find((l) => l.length + x.uids.length <= 3); if (t) { t.push(...x.uids); used.push(x); } } }
      else if (now - e.ts < TRIO_WAIT) return;
      const room = near.length ? null : this.rooms.get(e.room ?? ''); this.queue = this.queue.filter((x) => !used.includes(x)); for (const u of [...a, ...b]) this.send(u, { t: 'queue', on: null });
      if (room) { this.startRoom(room, now); continue; }
      const of = (l: string[]) => [0, 1, 2].map((i) => l[i] ?? null); this.startRoom(this.makeRoom([...of(a), ...of(b)], 'trio', 'ranked', { bo: ROUNDS, std: false, diff: 1, course: null, powers: true, size: 8, team: 1 }), now);
    }
  }
  enqueue(mode: QEntry['mode'], uids: string[], room: string | null, now: number) { this.queue = this.queue.filter((q) => !q.uids.some((x) => uids.includes(x))); this.queue.push({ mode, uids, ts: now, room }); for (const x of uids) this.send(x, { t: 'queue', on: { mode, ts: now } }); }
  matchmake(now: number) {
    this.matchTrio(now);
    for (const mode of ['duel', 'duo', 'ffa'] as const) {
      const q = this.queue.filter((e) => e.mode === mode && e.uids.every((u) => this.online(u) && !this.matchOf(u))).sort((a, b) => a.ts - b.ts); if (!q.length) continue;
      const rate = (e: QEntry) => e.uids.reduce((a, u) => a + this.row(u, mode).rating, 0) / e.uids.length; let pick: (string | null)[] | null = null, used: QEntry[] = [];
      if (mode === 'duel' && q.length >= 2) { const o = q.slice(1).sort((a, b) => Math.abs(rate(a) - rate(q[0])) - Math.abs(rate(b) - rate(q[0])))[0]; used = [q[0], o]; pick = [q[0].uids[0], o.uids[0]]; }
      const near = (l: QEntry[][], n: number) => { const r = (t: QEntry[]) => t.reduce((a, e) => a + rate(e), 0) / t.length; return [l[0], ...l.slice(1).sort((a, b) => Math.abs(r(a) - r(l[0])) - Math.abs(r(b) - r(l[0]))).slice(0, n - 1)].flat(); };
      if (mode === 'ffa' && q.length >= 4) { used = near(q.map((e) => [e]), 4); pick = used.map((e) => e.uids[0]); }
      if (mode === 'duo') { const teams: QEntry[][] = [], solo: QEntry[] = []; for (const e of q) if (e.uids.length === 2) teams.push([e]); else { solo.push(e); if (solo.length === 2) teams.push(solo.splice(0, 2)); } if (teams.length >= 2) { used = near(teams, 2); pick = used.flatMap((e) => e.uids); } }
      if (!pick) continue;
      this.queue = this.queue.filter((e) => !used.includes(e)); for (const u of pick) this.send(u!, { t: 'queue', on: null });
      this.startRoom(this.makeRoom(pick, mode, 'ranked', { bo: ROUNDS, std: true, diff: 1, course: null, powers: true, size: 8, team: 1 }), now);
    }
  }

  // ================================================================ tournois
  tourView(t: Tour) { return { id: t.id, size: t.size, team: t.team, diff: t.diff, r: t.r, bo: t.bo, ev: t.ev ?? null, done: t.done, next: t.next, entries: t.entries.map((e) => ({ name: e.name, uids: e.uids, r: this.entryElo(t, e) })), stages: t.stages, go: t.go ?? [] }; }
  entryElo(t: Tour, e: Entry) { const l = [...e.uids.map((u) => this.row(u, 'tour').rating), ...e.bots.map((b) => b.r ?? pr.START_ELO)]; return Math.round(l.reduce((a, x) => a + x, 0) / l.length); }
  startTour(r: Room, now: number): string | null {
    const entries: Entry[] = [], used = new Set<string>(), hum = r.seats.filter((s) => s).map((s) => s!.uid), lv = this.level(hum, r.opts, 'tour');
    // Vrai tirage au sort parmi tous les joueurs virtuels, du débutant au champion : le classement des participants ne compte pas, et chacun garde son niveau et sa balle.
    const draw = shuffle(RIVALS.filter((q) => q.r <= 2400)), pick = (): Bot => { const q = draw.find((x) => !used.has(x.id))!; used.add(q.id); return { id: q.id, name: q.name, r: q.r, diff: diffOf(q.r), profile: q.profile }; };
    for (let i = 0; i < r.opts.size; i++) {
      const uids = r.seats.slice(i * r.opts.team, (i + 1) * r.opts.team).filter((s) => s).map((s) => s!.uid), bots: Entry['bots'] = [];
      while (uids.length + bots.length < r.opts.team) bots.push(uids.length ? this.rival(lv, used, hum) : pick()); // seul l'équipier d'un joueur est de son niveau
      entries.push({ name: [...uids.map((u) => this.user(u).name), ...bots.map((b) => b.name)].join(' & '), uids, bots });
    }
    shuffle(entries); const field = entries.flatMap((e) => e.bots.map((b) => b.r!)), avg = field.length ? field.reduce((a, x) => a + x, 0) / field.length : lv, diff = diffOf(avg); // les récompenses suivent le niveau réel du tableau
    const t: Tour = { id: auth.token().slice(0, 12), room: r.code, size: r.opts.size, team: r.opts.team, diff, r: Math.round(avg), bo: ROUNDS, entries, stages: [], next: now, done: false, ts: now, ev: r.opts.pool === 'event' ? activeEvent(now)?.id ?? null : null };
    this.tours.set(t.id, t); r.tour = t.id; r.ready = []; this.tourStage(t, now); return null;
  }
  tourStage(t: Tour, now: number) {
    const cur = t.stages[t.stages.length - 1], alive = cur ? cur.map((p) => (p.win === 0 ? p.a : p.b)) : t.entries.map((_, i) => i); t.next = 0;
    if (!cur || cur.every((p) => p.win >= 0)) { t.go = []; const s: Pair[] = []; for (let i = 0; i < alive.length; i += 2) s.push({ a: alive[i], b: alive[i + 1], win: -1, match: null, score: '' }); t.stages.push(s); }
    this.tourMatches(t, now);
  }
  /** dernière vérification des matchs en attente d'un joueur parti */ nudged = 0;
  tourMatches(t: Tour, now: number, quiet = false) {
    const ev = t.ev ? EVENTS.get(t.ev) : null, st = t.stages.length - 1, room = this.rooms.get(t.room), o: Opts = { bo: ROUNDS, std: room?.opts.std ?? true, diff: t.diff, course: null, powers: room?.opts.powers ?? true, size: t.size, team: t.team };
    t.stages[st].forEach((p, i) => {
      if (p.win >= 0 || (p.match && this.runs.has(p.match)) || this.bg.has(t.id + i)) return;
      const es = [t.entries[p.a], t.entries[p.b]], all = es.flatMap((e) => e.uids), here = all.filter((u) => room?.seats.some((s) => s?.uid === u)), hum = here.length ? all : [];
      // Rien ne démarre sans les joueurs : le match attend que chacun de ceux qui sont là l'ait lancé. Déconnectés depuis une minute, ils ne bloquent plus leurs amis.
      if (here.length) { const on = here.filter((u) => this.online(u)), gone = !on.length && here.every((u) => now - (this.offAt.get(u) ?? 0) > 60e3) && !!room?.seats.some((s) => s && this.online(s.uid)); if (!gone && (!on.length || on.some((u) => !t.go?.includes(u)))) return; }
      const slots = this.varied(es.flatMap((e, team) => [...e.uids.map((u) => this.slot(u, team, o, null, 'tour')), ...e.bots.map((b) => this.slot(null, team, o, b))]), o.std);
      const m = newMatch({ id: auth.token().slice(0, 12), room: t.room, mode: t.team === 2 ? 'duo' : 'duel', kind: 'tour', std: o.std, bo: ROUNDS, mort: room?.opts.mort !== false, slots: slots.map((s) => (s.uid && !here.includes(s.uid) ? { ...s, left: true, relay: true } : s)), courses: pickCourses(ROUNDS, null, Math.random, ev ? { id: ev.id, courses: ev.courses.map((c) => c.id), mix: ev.mix, only: true } : poolAt(now, false)), tour: t.id }); p.match = m.id;
      this.deal(m); if (hum.length) { const r = this.runner(m); this.runs.set(m.id, r); m.first = this.opener(m); r.startRound(now, 0); } else this.play({ tour: t.id, stage: st, i, m, clock: { now: 0 } });
    });
    if (!quiet) this.pushTour(t);
  }
  /** Joue en arrière-plan un match de tournoi entre bots, depuis le début ou depuis un état repris. */
  play(j: { tour: string; stage: number; i: number; m: Match; clock: Clock }) { this.bg.set(j.tour + j.i, { ...j, g: playOut(j.m, Math.random, j.clock) }); }
  pushTour(t: Tour) { this.put('tour', t.id, t); const r = this.rooms.get(t.room); if (r) this.pushRoom(r); }
  tourResult(id: string, st: number, i: number, m: Match, now: number) {
    const t = this.tours.get(id); if (!t || !t.stages[st]) return; const p = t.stages[st][i]; p.win = m.winner; p.score = (m.bo > 1 ? m.wins : m.wins.map((_, k) => m.results.reduce((a, r) => a + r.teams[k], 0))).join(' – ');
    const lost = t.entries[p.win === 0 ? p.b : p.a], left = t.size / 2 ** (st + 1); this.tourPrize(t, lost, left + 1, now); // place = nombre d'équipes restantes + 1
    if (t.stages[st].every((q) => q.win >= 0)) { if (t.stages[st].length === 1) { t.done = true; this.tourPrize(t, t.entries[p.win === 0 ? p.a : p.b], 1, now); this.sql.exec('INSERT OR REPLACE INTO tours VALUES(?,?,?)', t.id, now, JSON.stringify(this.tourView(t))); } else t.next = now + 600; }
    this.pushTour(t); if (t.done) { this.drop('tour', t.id); if (!this.rooms.has(t.room)) this.tours.delete(t.id); }
  }
  tourPrize(t: Tour, e: Entry, place: number, now: number) {
    for (const uid of e.uids) {
      if (!this.rooms.get(t.room)?.seats.some((s) => s?.uid === uid)) continue; // parti avant la fin : pas de récompense
      const u = this.user(uid), g = pr.noGains(), rank = place === 1 ? 3 : place === 2 ? 2 : place <= 4 ? 1 : 0, k = 0.5 + 0.25 * t.diff;
      u.p.tot.tours++; if (rank === 3) u.p.tot.tourWins++;
      pr.grant(u.p, g, { xp: Math.round([20, 45, 80, 140][rank] * k), coins: Math.round([20, 60, 120, 240][rank] * k), gems: rank === 3 ? 2 + Math.round(t.diff) : 0, chest: rank === 3 ? (t.diff >= 3 ? 4 : 3) : rank === 2 ? 1 : undefined });
      const e = t.ev ? EVENTS.get(t.ev) : null; if (e) { const q = tourPoints(place, t.diff); advance(e, u.p, g, q, { evtour: rank === 3 ? 1 : 0 }); this.addEv(e, uid, q, rank === 3, 0, now); g.ev = q; }
      pr.track(u.p, now, { tour: 1 }); pr.checkAch(u.p, g, now); this.save(u);
      this.sql.exec('INSERT OR REPLACE INTO tp VALUES(?,?,?,?)', uid, t.id, now, place); this.send(uid, { t: 'prize', place, gains: g, ev: t.ev ?? null }); this.send(uid, this.me(uid));
    }
  }

  // ================================================================ défi quotidien
  /** Les nouveaux parcours entrent dans le défi le 30 décembre 2026 : jamais de changement en cours de journée. */
  dailyCourse(now: number) { const d = pr.dayOf(now), [l, k] = d < 20817 ? [CLASSICS, 7] : [ALL, 11]; return l[(d * k) % l.length].id + (Math.floor(d / 10) % 2 ? '~m' : ''); }
  dailyDone(u: User, o: { t: number | null; shots: number; pen: number } | undefined, g: pr.Gains, now: number) {
    if (o?.t == null) return; const day = pr.dayOf(now), score = Math.round((o.t + 2 * o.shots + 3 * o.pen) * 100) / 100, r = this.sql.exec('SELECT score FROM daily WHERE day=? AND uid=?', day, u.id).toArray()[0];
    if (!r || r.score === null) { pr.grant(u.p, g, { coins: 80, xp: 50 }); u.p.tot.dailies++; pr.track(u.p, now, { daily: 1 }); }
    if (!r || r.score === null || score < (r.score as number)) this.sql.exec('INSERT INTO daily VALUES(?,?,1,?,?,?,?) ON CONFLICT(day,uid) DO UPDATE SET score=excluded.score,time=excluded.time,shots=excluded.shots,pen=excluded.pen', day, u.id, score, o.t, o.shots, o.pen);
  }

  // ================================================================ commandes
  ops: Record<string, (this: League, uid: string, m: Msg, now: number) => Msg | string | null | void> = {
    // --- partie
    shoot(uid, m, now) { const r = this.matchOf(uid); if (!r) return 'Aucun match en cours.'; const i = r.m.slots.findIndex((s) => s.uid === uid); r.advance(now); const e = r.shoot(i, Number(m.dx), Number(m.dy), Number(m.tick), Array.isArray(m.pw) ? m.pw.slice(0, 2).map(Number) : [], now, Array.isArray(m.at) ? [Number(m.at[0]), Number(m.at[1])] : undefined); if (e) this.send(uid, { t: 'ball', s: i, b: r.m.balls[i], mid: r.m.id, now }); return e; },
    place(uid, m, now) { const r = this.matchOf(uid); if (!r) return 'Aucun match en cours.'; r.advance(now); return r.place(r.m.slots.findIndex((s) => s.uid === uid), Number(m.x), Number(m.y), now); },
    power(uid, m, now) { const r = this.matchOf(uid); if (!r) return 'Aucun match en cours.'; return r.power(r.m.slots.findIndex((s) => s.uid === uid), clampInt(m.slot, 0, 1, 0), Number(m.tick), now); },
    go(uid, _m, now) { this.matchOf(uid)?.go(uid, now); },
    /** Visée en direct, relayée telle quelle aux autres joueurs du match (sur Supabase, les clients se l'envoient par le canal du match). */
    aim(uid, m) { const r = this.matchOf(uid), d = m.d; if (!r || !(d === null || (Array.isArray(d) && d.length === 3 && d.every(Number.isFinite)))) return; const s = r.m.slots.findIndex((q) => q.uid === uid); for (const q of [...r.m.slots.map((x) => x.uid), ...this.eyes(r.m.id)]) if (q && q !== uid) this.send(q, { t: 'live', s, d }); },
    say(uid, m, now) { const i = clampInt(m.i, 0, QUICK.length - 1, 0), r = this.matchOf(uid), room = this.roomOf(uid), to = r ? [...r.m.slots.map((s) => (s.left ? null : s.uid)), ...this.eyes(r.m.id)] : room ? room.seats.map((s) => s?.uid) : []; if (r) { if (this.chatty(r.m, uid, now)) return 'Doucement ! Attends quelques secondes.'; this.tell(r.m, uid, QUICK[i], now); } for (const o of to) if (o) this.send(o, { t: 'say', uid, i }); },
    /** Message libre dans la conversation de la partie, joueur ou spectateur. */
    talk(uid, m, now) {
      const r = this.matchOf(uid) ?? this.runs.get(this.watch.get(uid)?.mid ?? ''); if (!r) return 'La partie est terminée.'; const txt = clean(m.txt, TALK_LEN); if (!txt) return 'Écris d’abord un message.';
      if (this.chatty(r.m, uid, now)) return 'Doucement ! Attends quelques secondes.'; this.tell(r.m, uid, txt, now); return { sent: this.talks.get(r.m.id)!.at(-1)!.id };
    },
    /** Observer un ami en pleine partie. */
    watch(uid, m, now) {
      const f = String(m.uid); if (!this.friendIds(uid).includes(f)) return 'Tu ne peux observer que tes amis.'; if (this.matchOf(uid)) return 'Tu es déjà en match.';
      const r = this.matchOf(f); if (!r) return 'Sa partie n’est pas en cours.'; r.advance(now); if (r.m.phase === 'done') return 'Sa partie vient de se terminer.';
      this.unwatch(uid); this.watch.set(uid, { f, mid: r.m.id }); this.send(uid, { t: 'match', m: this.view(r.m), mid: r.m.id, now }); this.tellEyes(r.m.id);
    },
    unwatch(uid) { this.unwatch(uid); },
    quit(uid, _m, now) {
      const r = this.matchOf(uid); if (!r) return; const team = r.m.slots.find((s) => s.uid === uid)!.team; r.leave(uid);
      // Plus aucun humain : inutile de jouer la suite, l'équipe adverse l'emporte.
      if (r.m.slots.every((s) => !s.uid || s.left)) { if (r.m.winner < 0) r.m.winner = r.m.slots.find((s) => s.team !== team)?.team ?? 0; r.m.phase = 'done'; this.kick(now); }
    },
    /** En tournoi, chacun lance son match quand il est prêt. */
    tourgo(uid, _m, now) { const r = this.roomOf(uid), t = r?.tour ? this.tours.get(r.tour) : null; if (!t || t.done) return 'Ce tournoi est terminé.'; if (this.matchOf(uid)) return 'Ton match est en cours.'; t.go ??= []; if (!t.go.includes(uid)) t.go.push(uid); this.tourMatches(t, now); },
    // --- messagerie privée, entre amis seulement
    dm(uid, m, now) {
      const f = String(m.uid), txt = clean(m.txt, DM_LEN); if (!txt) return 'Écris d’abord un message.'; if (!this.friendIds(uid).includes(f)) return 'Tu ne peux écrire qu’à tes amis.';
      if ((this.sql.exec('SELECT COUNT(*) AS n FROM dm WHERE a=? AND ts>?', uid, now - 10e3).one().n as number) >= 8) return 'Doucement ! Attends quelques secondes.';
      const k = [uid, f].sort().join('|'), id = (this.sql.exec('SELECT COALESCE(MAX(id),0) AS n FROM dm').one().n as number) + 1; this.sql.exec('INSERT INTO dm(id,k,a,b,ts,txt) VALUES(?,?,?,?,?,?)', id, k, uid, f, now, txt); this.sql.exec('INSERT OR REPLACE INTO dmr VALUES(?,?,?)', uid, f, id);
      this.sql.exec('DELETE FROM dm WHERE k=? AND id<=COALESCE((SELECT id FROM dm WHERE k=? ORDER BY id DESC LIMIT 1 OFFSET ?),0)', k, k, DM_KEEP);
      const d = { id, a: uid, ts: now, txt }; this.send(uid, { t: 'dm', with: f, d }); this.send(f, { t: 'dm', with: uid, d, who: this.mini(uid), n: this.unread(f, uid) }); return { sent: id };
    },
    dms(uid, m) {
      const f = String(m.uid); if (!this.friendIds(uid).includes(f)) return 'Tu ne peux écrire qu’à tes amis.'; const k = [uid, f].sort().join('|'), to = clampInt(m.before, 1, 1e15, 1e15), l = this.sql.exec('SELECT id,a,ts,txt FROM dm WHERE k=? AND id<? ORDER BY id DESC LIMIT 41', k, to).toArray();
      if (!m.before && l[0]) this.read(uid, f, l[0].id as number); return { l: l.slice(0, 40).reverse(), more: l.length > 40 };
    },
    dmread(uid, m) { this.read(uid, String(m.uid), clampInt(m.id, 0, 1e15, 0)); },
    /** Note de mise à jour lue : elle ne s'affiche qu'une fois par joueur, quel que soit son appareil. */
    news(uid, m) { const v = String(m.v); if (!/^\d{1,3}\.\d{1,3}$/.test(v)) return; const u = this.user(uid); if (u.p.news === v) return; u.p.news = v; this.save(u); },
    // --- salons
    quick(uid, m, now) { if (this.matchOf(uid)) return 'Tu es déjà en match.'; const mode = (['duel', 'duo', 'trio', 'ffa', 'solo'] as const).find((x) => x === m.mode); if (!mode) return 'Mode inconnu.'; const train = !!m.training || mode === 'solo', r = this.makeRoom([uid], mode, train ? 'training' : 'friendly', this.options({ ...m, comp: !train }, mode, undefined, train)); if (mode === 'trio' && !train) { this.pushRoom(r); this.enqueue('trio', [uid], r.code, now); return null; } return this.startRoom(r, now); },
    create(uid, m) { if (this.matchOf(uid)) return 'Tu es déjà en match.'; const mode = (['duel', 'duo', 'trio', 'ffa', 'tour'] as const).find((x) => x === m.mode) ?? 'duo', r = this.makeRoom([uid], mode, 'friendly', this.options({ ...m, comp: !!TEAM[mode] && !!m.team2 }, mode)); this.pushRoom(r); return { code: r.code }; },
    join(uid, m) {
      const r = this.rooms.get(String(m.code ?? '').trim().toUpperCase()); if (!r || r.kind === 'daily' || r.kind === 'training') return 'Aucun salon avec ce code.'; if (r.seats.some((s) => s?.uid === uid)) { this.pushRoom(r); return null; }
      if (this.matchOf(uid)) return 'Tu es déjà en match.'; const i = r.seats.findIndex((s) => !s); if (i < 0 || !this.free(r)) return 'Ce salon est complet.'; this.leaveRoom(uid); r.seats[i] = { uid }; if (r.opts.comp) r.ready.push(uid); // en équipe, rejoindre suffit : l'hôte peut lancer tout de suite
      this.pushRoom(r); return { code: r.code };
    },
    leave(uid) { this.leaveRoom(uid); this.send(uid, { t: 'room', room: null }); },
    opts(uid, m) {
      const r = this.roomOf(uid); if (!r || r.host !== uid || r.match || r.kind !== 'friendly' || r.opts.comp || (r.tour && !this.tours.get(r.tour)?.done)) return 'Seul l’hôte peut régler le salon.'; const mode = (['duel', 'duo', 'trio', 'ffa', 'tour'] as const).find((x) => x === m.mode) ?? r.mode, o = this.options(m, mode, r.opts), n = this.seatCount(mode, o), hum = r.seats.filter((s) => s);
      if (hum.length > n) return 'Trop de joueurs pour ce mode.'; if (mode !== r.mode || n !== r.seats.length) r.seats = Array.from({ length: n }, (_, i) => hum[i] ?? null); r.mode = mode; r.opts = o; r.ready = []; r.tour = null; this.pushRoom(r);
    },
    seat(uid, m) { const r = this.roomOf(uid), i = clampInt(m.i, 0, 31, 0); if (!r || r.match || r.opts.comp || i >= r.seats.length || r.seats[i]) return 'Place occupée.'; r.seats[r.seats.findIndex((s) => s?.uid === uid)] = null; r.seats[i] = { uid }; r.ready = r.ready.filter((x) => x !== uid); this.pushRoom(r); },
    ready(uid, m) { const r = this.roomOf(uid); if (!r) return 'Salon fermé.'; r.ready = r.ready.filter((x) => x !== uid); if (m.on) r.ready.push(uid); this.pushRoom(r); },
    start(uid, _m, now) { const r = this.roomOf(uid); if (!r || r.host !== uid) return 'Seul l’hôte peut lancer.'; if (r.seats.some((s) => s && s.uid !== uid && this.online(s.uid) && !r.ready.includes(s.uid))) return 'Tout le monde n’est pas prêt.'; for (const s of r.seats) if (s && s.uid !== uid && !this.online(s.uid)) this.leaveRoom(s.uid); if (r.mode === 'trio' && r.opts.comp) { if (r.match) return 'La partie est déjà lancée.'; this.enqueue('trio', r.seats.filter((s) => s).map((s) => s!.uid), r.code, now); return null; } return this.startRoom(r, now); },
    kickout(uid, m) { const r = this.roomOf(uid); if (!r || r.host !== uid || r.match || m.uid === uid) return 'Impossible.'; if (r.seats.some((s) => s?.uid === m.uid)) { this.leaveRoom(m.uid as string); this.send(m.uid as string, { t: 'room', room: null }); } },
    invite(uid, m) { const r = this.roomOf(uid), f = String(m.uid); if (!r) return 'Crée d’abord un salon.'; if (!this.friendIds(uid).includes(f)) return 'Ce joueur n’est pas dans tes amis.'; if (!this.online(f)) return 'Ton ami n’est pas connecté : envoie-lui le code ' + r.code + '.'; this.send(f, { t: 'invite', from: this.mini(uid), code: r.code, mode: r.mode, team: !!r.opts.comp }); return {}; },
    /** Revanche : recrée le même type de partie que la dernière jouée ensemble et invite l'ami. */
    rematch(uid, m) {
      const f = String(m.uid), last = this.lastWith(uid, f); if (!this.friendIds(uid).includes(f) || !last) return 'Vous n’avez pas encore joué ensemble.'; const s = this.status(f); if (s.st === 'off') return 'Ton ami est hors ligne.'; if (s.st === 'play') return 'Ton ami est en pleine partie.'; if (this.matchOf(uid)) return 'Tu es déjà en match.';
      const mode = last.mode === 'solo' ? 'duel' : last.mode, r = this.makeRoom([uid], mode, 'friendly', this.options({ std: last.std, comp: last.team && !!TEAM[mode] }, mode)); this.pushRoom(r); this.send(f, { t: 'invite', from: this.mini(uid), code: r.code, mode, team: !!r.opts.comp, rematch: true }); return { code: r.code };
    },
    queue(uid, m, now) {
      const mode = (['duel', 'duo', 'trio', 'ffa'] as const).find((x) => x === m.mode); if (!mode) return 'Mode inconnu.'; if (this.matchOf(uid)) return 'Tu es déjà en match.'; const r = this.roomOf(uid); let uids = [uid];
      if (mode === 'trio') { const c = r?.mode === 'trio' && r.opts.comp ? r : this.makeRoom([uid], 'trio', 'friendly', this.options({ comp: true }, 'trio')); if (c.host !== uid) return 'C’est à l’hôte de lancer la recherche.'; this.pushRoom(c); this.enqueue('trio', c.seats.filter((s) => s).map((s) => s!.uid), c.code, now); return; }
      if (mode === 'duo' && r) { const h = r.seats.filter((s) => s).map((s) => s!.uid); if (h.length === 2) { if (r.host !== uid) return 'C’est à l’hôte de lancer la recherche.'; if (!h.every((x) => this.online(x))) return 'Ton partenaire n’est pas connecté.'; uids = h; } }
      this.enqueue(mode, uids, r?.code ?? null, now);
    },
    cancel(uid, _m, now) { return this.cancel(uid, now); },
    unqueue(uid) { this.queue = this.queue.filter((q) => { if (!q.uids.includes(uid)) return true; for (const x of q.uids) this.send(x, { t: 'queue', on: null }); return false; }); },
    // --- défi quotidien
    daily(uid, _m, now) { const day = pr.dayOf(now), top = this.sql.exec('SELECT uid,score,time,shots,pen FROM daily WHERE day=? AND score IS NOT NULL ORDER BY score LIMIT 50', day).toArray().map((r) => ({ ...this.mini(r.uid as string), score: r.score, time: r.time, shots: r.shots, pen: r.pen })), mine = this.sql.exec('SELECT tries,score FROM daily WHERE day=? AND uid=?', day, uid).toArray()[0]; return { course: this.dailyCourse(now), top, tries: DAILY_TRIES - ((mine?.tries as number) ?? 0), best: mine?.score ?? null, end: (day + 1) * 864e5 - 3600e3 }; },
    dailyStart(uid, _m, now) {
      if (this.matchOf(uid)) return 'Tu es déjà en match.'; const day = pr.dayOf(now), r = this.sql.exec('SELECT tries FROM daily WHERE day=? AND uid=?', day, uid).toArray()[0]; if (r && (r.tries as number) >= DAILY_TRIES) return 'Plus d’essai aujourd’hui. Reviens demain !';
      this.sql.exec('INSERT INTO daily VALUES(?,?,1,NULL,NULL,NULL,NULL) ON CONFLICT(day,uid) DO UPDATE SET tries=tries+1', day, uid); return this.startRoom(this.makeRoom([uid], 'solo', 'daily', { bo: 1, std: true, diff: 1, course: null, powers: false, size: 8, team: 1 }), now);
    },
    // --- progression
    equip(uid, m) {
      const u = this.user(uid), p = u.p, v = String(m.v); if (m.k === 'ball' && p.balls[v] && BALL.get(v)?.skin) p.skin = v; else if (m.k === 'ball' && p.balls[v]) { p.ball = v; p.skin = ''; } else if (m.k === 'avatar' && p.avatars.includes(v)) p.avatar = v; else if (m.k === 'title' && p.titles.includes(v)) p.title = v;
      else if (m.k === 'power') { const i = clampInt(m.i, 0, 1, 0), id = v as PowerId; if (!Object.hasOwn(POWERS, id)) return 'Atout inconnu.'; if (!p.cards.includes(id)) return 'Cette carte se trouve dans les coffres.'; if (p.powers[1 - i] === id) p.powers[1 - i] = p.powers[i]; p.powers[i] = id; } else return 'Indisponible.';
      this.save(u); this.send(uid, this.me(uid)); const r = this.roomOf(uid); if (r) this.pushRoom(r);
    },
    stat(uid, m) { const u = this.user(uid), e = pr.upgradeStat(u.p, m.s as Stat); if (e) return e; const g = pr.noGains(); pr.checkAch(u.p, g, Date.now()); this.save(u); this.send(uid, this.me(uid)); return { s: STATS.indexOf(m.s as Stat) }; },
    ballup(uid, m) { const u = this.user(uid), e = pr.upgradeBall(u.p, String(m.b)); if (e) return e; this.save(u); this.send(uid, this.me(uid)); },
    chest(uid, m, now) { const u = this.user(uid), loot = pr.openChest(u.p, clampInt(m.i, 0, 99, 0), Math.random); if (!loot) return 'Coffre introuvable.'; const g = pr.noGains(); pr.checkAch(u.p, g, now); this.save(u); this.send(uid, this.me(uid)); return { loot, ach: g.ach }; },
    buy(uid, m) { const u = this.user(uid), e = pr.buy(u.p, String(m.k), String(m.v)); if (e) return e; this.save(u); this.send(uid, this.me(uid)); },
    login(uid, _m, now) { const u = this.user(uid), g = pr.claimLogin(u.p, now); if (!g) return 'Déjà récupéré aujourd’hui.'; this.save(u); this.send(uid, this.me(uid)); return { gains: g, streak: u.p.login.streak }; },
    mission(uid, m, now) { const u = this.user(uid), g = pr.claimMission(u.p, String(m.m), now); if (!g) return 'Mission non terminée.'; pr.checkAch(u.p, g, now); this.save(u); this.send(uid, this.me(uid)); return { gains: g }; },
    /** Photo d'un joueur, demandée une fois par version et gardée par le téléphone. */
    photo(_uid, m) { const r = this.sql.exec('SELECT v,data FROM photos WHERE uid=?', String(m.uid)).toArray()[0]; return { v: r?.v ?? 0, data: r?.data ?? null }; },
    // --- social
    addFriend(uid, m, now) {
      const q = String(m.code ?? '').trim(), f = (m.uid ? this.sql.exec('SELECT id FROM users WHERE id=?', String(m.uid)) : this.sql.exec('SELECT id FROM users WHERE code=? OR lname=?', q.toUpperCase(), q.toLowerCase())).toArray()[0]?.id as string | undefined; if (!f) return 'Aucun joueur avec cet identifiant.'; if (f === uid) return 'C’est ton propre identifiant !';
      const ex = this.sql.exec('SELECT a,ok FROM friends WHERE (a=? AND b=?) OR (a=? AND b=?)', uid, f, f, uid).toArray()[0]; if (ex?.ok) return 'Vous êtes déjà amis.'; if (ex?.a === uid) return 'Demande déjà envoyée.';
      if (ex) this.sql.exec('UPDATE friends SET ok=1 WHERE a=? AND b=?', f, uid); else this.sql.exec('INSERT INTO friends VALUES(?,?,0,?)', uid, f, now); this.send(uid, this.friends(uid)); this.send(f, this.friends(f)); this.send(f, { t: 'toast', msg: ex ? this.user(uid).name + ' est maintenant ton ami.' : this.user(uid).name + ' veut t’ajouter en ami.' }); return { name: this.user(f).name, done: !!ex };
    },
    answer(uid, m) { const f = String(m.uid); if (m.ok) this.sql.exec('UPDATE friends SET ok=1 WHERE a=? AND b=?', f, uid); else this.sql.exec('DELETE FROM friends WHERE a=? AND b=? AND ok=0', f, uid); this.send(uid, this.friends(uid)); this.send(f, this.friends(f)); if (m.ok) this.send(f, { t: 'toast', msg: this.user(uid).name + ' a accepté ta demande.' }); },
    unfriend(uid, m) { const f = String(m.uid); this.sql.exec('DELETE FROM friends WHERE (a=? AND b=?) OR (a=? AND b=?)', uid, f, f, uid); this.send(uid, this.friends(uid)); this.send(f, this.friends(f)); },
    profile(uid, m) {
      const f = String(m.uid ?? uid); if (f !== uid && !this.friendIds(uid).includes(f)) return 'Profil réservé à ses amis.'; const u = this.user(f), p = u.p, ladders: Record<string, pr.LadderRow> = {}; for (const l of Object.keys(pr.LADDERS) as pr.Ladder[]) ladders[l] = this.row(f, l);
      const hist = this.sql.exec('SELECT m.data FROM mp JOIN matches m ON m.id=mp.id WHERE mp.uid=? ORDER BY mp.ts DESC LIMIT 25', f).toArray().map((r) => JSON.parse(r.data as string)), tours = this.sql.exec('SELECT tp.place,tp.ts,t.data FROM tp JOIN tours t ON t.id=tp.id WHERE tp.uid=? ORDER BY tp.ts DESC LIMIT 15', f).toArray().map((r) => { const d = JSON.parse(r.data as string); return { place: r.place, ts: r.ts, size: d.size, team: d.team, diff: d.diff, r: d.r }; });
      const pairs = this.sql.exec('SELECT * FROM pairs WHERE a=? OR b=? ORDER BY (w+x+cw+cx) DESC LIMIT 5', f, f).toArray().map((r) => ({ ...r, mate: this.mini((r.a === f ? r.b : r.a) as string) })), duos = this.sql.exec('SELECT * FROM duos WHERE a=? OR b=? ORDER BY rating DESC LIMIT 8', f, f).toArray().map((r) => ({ rating: r.rating, w: r.w, l: r.x, peak: r.peak, mate: this.mini((r.a === f ? r.b : r.a) as string) })); return { ...this.mini(f), code: f === uid ? u.code : null, created: u.created, tot: p.tot, best: p.best, balls: pr.ownedBalls(p), ach: p.ach, seasons: p.seasons, ladders, hist, tours, pairs, duos, st: statsOf(p.up, p.ball, p.balls[p.ball]?.lvl ?? 1) };
    },
    films(uid, m) {
      const f = String(m.uid ?? uid); if (f !== uid && !this.friendIds(uid).includes(f)) return 'Profil réservé à ses amis.';
      const list = this.sql.exec('SELECT id,kind,data FROM films WHERE uid=? ORDER BY kind DESC,score DESC,ts DESC', f).toArray().map((r) => ({ id: r.id as string, kind: r.kind as 0 | 1, d: JSON.parse(r.data as string) as Film })).filter((r) => valid(r.d)); return { list: list.map((r) => cardOf(r.id, r.kind, r.d)) };
    },
    film(uid, m) {
      const r = this.sql.exec('SELECT uid,data FROM films WHERE id=?', String(m.f)).toArray()[0]; if (!r) return 'Ce replay n’est plus disponible.'; if (r.uid !== uid && !this.friendIds(uid).includes(r.uid as string)) return 'Profil réservé à ses amis.';
      const d = JSON.parse(r.data as string) as Film; return valid(d) ? { film: d } : 'Ce replay date d’une ancienne version du jeu.';
    },
    ladder(uid, m) {
      const two = (r: Record<string, unknown>) => ({ a: this.mini(r.a as string), b: this.mini(r.b as string), rating: r.rating, w: r.w, l: r.x, mine: r.a === uid || r.b === uid });
      if (m.l === 'duos') return { rows: this.sql.exec('SELECT * FROM duos ORDER BY rating DESC LIMIT 50').toArray().map(two), mine: this.sql.exec('SELECT * FROM duos WHERE a=? OR b=? ORDER BY rating DESC LIMIT 8', uid, uid).toArray().map((r) => ({ rating: r.rating, peak: r.peak, w: r.w, l: r.x, mate: this.mini((r.a === uid ? r.b : r.a) as string) })) };
      if (m.l === 'pairs') return { rows: this.sql.exec('SELECT * FROM pairs WHERE w+x>0 ORDER BY rating DESC LIMIT 50').toArray().map(two) };
      return { rows: this.sql.exec('SELECT uid,rating,w,x FROM ladders WHERE l=? AND w+x>0 ORDER BY rating DESC LIMIT 50', String(m.l)).toArray().map((r) => ({ ...this.mini(r.uid as string), rating: r.rating, w: r.w, l: r.x })) };
    },
    /** Classement d'un événement, en cours ou terminé : l'historique est conservé. */
    evladder(uid, m) { const id = String(m.ev), rows = this.sql.exec('SELECT uid,pts,w,n FROM evpts WHERE ev=? ORDER BY pts DESC, ts LIMIT 50', id).toArray().map((r) => ({ ...this.mini(r.uid as string), rating: r.pts, w: r.w, n: r.n })), mine = this.sql.exec('SELECT pts FROM evpts WHERE ev=? AND uid=?', id, uid).toArray()[0]; return { rows, mine: mine ? { pts: mine.pts, rank: 1 + (this.sql.exec('SELECT COUNT(*) AS n FROM evpts WHERE ev=? AND pts>?', id, mine.pts).one().n as number) } : null }; },
    sync(uid, _m, now) { const r = this.matchOf(uid) ?? this.runs.get(this.watch.get(uid)?.mid ?? ''); return { match: r ? this.view(r.m) : null, now }; },
    /** Fiche publique d'un joueur, ouverte en touchant sa photo. */
    card(uid, m) {
      const f = String(m.uid); if (!this.sql.exec('SELECT id FROM users WHERE id=?', f).toArray().length) return 'Joueur introuvable.'; const u = this.user(f), t = u.p.tot, ladders = Object.fromEntries((Object.keys(pr.LADDERS) as pr.Ladder[]).map((l) => { const r = this.row(f, l); return [l, { rating: r.rating, peak: r.peak }]; })), x = this.sql.exec('SELECT ok FROM friends WHERE (a=? AND b=?) OR (a=? AND b=?)', uid, f, f, uid).toArray()[0];
      const xp = pr.levelOf(u.p.xp); return { ...this.mini(f), xp: xp.into / xp.need, ball: u.p.skin || u.p.ball, ladders, games: t.games, wins: t.wins, losses: t.losses, fins: t.fins, shots: t.shots, hio: t.hio, tours: t.tourWins, st: statsOf(u.p.up, u.p.ball, u.p.balls[u.p.ball]?.lvl ?? 1), rec: this.recent(f), rel: f === uid ? 'me' : x ? (x.ok ? 'ok' : 'wait') : 'none' };
    },
  };
}
