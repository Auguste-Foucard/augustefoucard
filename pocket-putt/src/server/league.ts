import { LIG_PLAN, LIG_PRIZE, LIG_TEAMS, ligOpen, ligTable, ligTurn } from '../shared/ligue.ts';
import { pushHost, type Push } from './push.ts';
import { behind } from '../shared/exploits.ts';
import { cardOf, facts, filmOf, highlights, valid, type Film } from '../shared/film.ts';
import { DurableObject } from 'cloudflare:workers';
import type { Env } from './worker.ts';
import { ALONE, AMIS, crews, EMPTY, HOLD, HOLD_MAX, next, QMODES, SEARCH, seatsOf, split, type QEntry, type QMode } from './queue.ts';
import { migrate } from './db.ts';
import * as auth from './auth.ts';
import { BALL, ballOf, passives, BALLS, diffOf, POWER_IDS, POWERS, precious, params, QUICK, STANDARD, statsOf, STATS, STD, TRAIN_ELO, type PowerId, type Stat, type StatLevels } from '../shared/data.ts';
import { ratingOf } from '../shared/ai.ts';
import { baseId, CLASSICS, COURSES as ALL, EVERY, TARGETS } from '../shared/courses.ts'; import { TERRAINS10 } from '../shared/terrains10.ts';
import { MURS, semAdvance, semMode, semOf, semPoints, semSlot, type SemId } from '../shared/semaine.ts';
import { activeEvent, advance, BUILTIN, checkEvent, courseOpen, EVENTS, matchPoints, poolAt, register, tourPoints, type EventDef } from '../shared/events.ts';
import { newMatch, podium, ranks, pickCourses, playOut, ROUNDS, Runner, TEAM, teamOf, type Clock, type Match, type Mode, type Recent, type Slot, type Talk } from '../shared/match.ts';
import { botTitle, discover } from '../shared/titres.ts';
import { takeFete } from '../shared/fetes.ts';
import { SWAPS, type Trade } from '../shared/shop.ts';
import * as pr from '../shared/progress.ts';
import { VERSION } from '../shared/news.ts';
import { RIVAL, RIVALS } from '../shared/rivals.ts';
import type { BotCfg } from '../shared/ai.ts';

interface User { id: string; code: string; name: string; created: number; p: pr.Profile }
type Seat = { uid: string } | null;
/** Messagerie : longueur d'un message, et nombre gardé par conversation. */
const DM_LEN = 300, DM_KEEP = 300, TALK_LEN = 160, TALK_KEEP = 60;
interface Opts { /** événement de la semaine */ sem?: SemId; bo: number; std: boolean; diff: number; /** niveau des bots : -1 = celui des joueurs, sinon un niveau de TRAIN_ELO */ lvl?: number; course: string | null; powers: boolean; size: number; team: number; /** compétition : adversaires choisis selon le classement, aucun réglage */ comp?: boolean; /** mode Mort (absent = actif) */ mort?: boolean; /** « event » : uniquement les parcours de l'événement en cours */ pool?: 'mix' | 'event'; /** Ligue 2v2 : un tournoi où quatre équipes se rencontrent toutes */ lig?: boolean }
type Bot = BotCfg & { name: string };
interface Room { code: string; host: string; mode: Mode | 'tour'; kind: Match['kind']; opts: Opts; seats: Seat[]; ready: string[]; match: string | null; tour: string | null; ts: number; /** groupes réunis par la recherche : chacun retrouve la file si un autre annule */ parties?: string[][] }
interface Entry { name: string; uids: string[]; bots: Bot[] }
interface Pair { a: number; b: number; win: number; match: string | null; score: string; tb?: boolean }
interface Tour { id: string; room: string; size: number; team: number; diff: number; /** classement moyen des bots engagés */ r?: number; bo: number; entries: Entry[]; stages: Pair[][]; next: number; done: boolean; ts: number; ev?: string | null; lig?: boolean; /** joueurs prêts pour leur prochain match */ go?: string[]; /** parcours de chaque tour du tableau, les mêmes pour tous ses matchs */ maps?: string[][]; /** joueurs venus de plusieurs salons : personne ne peut bloquer les autres */ pub?: boolean; /** début du tour en cours */ at?: number }
type Msg = Record<string, unknown>;
const SEATS: Record<Mode, number> = { solo: 1, duel: 2, duo: 4, trio: 6, ffa: 4 };
/** Un adversaire virtuel porte le cadre d'un joueur de son classement. */
/** Texte écrit par un joueur : sans caractères invisibles ni retours à la ligne, et de longueur limitée. */
const clean = (t: unknown, n: number) => String(t ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ').trim().slice(0, n);
/** Classement après une rencontre : variation, nouvelle valeur ; `x` : victoire exceptionnelle ; `b` : part de la variation due à la série, `s` : longueur de la série. */
interface Delta { d: number; r: number; x?: number; b?: number; s?: number }
const botPres = (r: number) => pr.PRESTIGE.filter((x) => r >= x.elo + 40).length;
const DAILY_TRIES = 3, MAX_CHESTS = 12, PHOTO_MAX = 26000, PHOTO_DAY = 12;
const shuffle = <T,>(a: T[]): T[] => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clampInt = (v: unknown, a: number, b: number, d: number) => { const n = Math.trunc(Number(v)); return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : d; };

/** Notification à faire : message privé, invitation ou demande d'ami. */
type Kind = 'm' | 'i' | 'f'; interface Ring { k: Kind; from: string; id?: number; txt?: string; code?: string }
/** Motifs d'un signalement. */
const WHY = ['pseudo', 'messages', 'triche', 'autre'];
export interface Plainte { a: string; an: string; b: string; bn: string; why: string; ctx: string }
const INV_MS = 6e5, LABEL: Record<string, string> = { duel: '1v1', duo: '2v2', trio: '3v3', ffa: 'chacun pour soi' };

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
  /** Notifications prêtes à partir, notifications retenues le temps de savoir si le joueur a vraiment l'écran sous les yeux, et dernières envoyées. */
  outbox: Push[] = []; held: { uid: string; n: Ring; at: number }[] = []; rung = new Map<string, number>(); hidden = new WeakSet<WebSocket>();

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
        this.sql.exec('DELETE FROM push WHERE uid=?', u.id); const rec = auth.code(12); this.sql.exec('UPDATE users SET pw=?, rec=? WHERE id=?', await auth.hashPw(pw, u.salt as string), await auth.hashPw(rec, u.salt as string), u.id); this.sql.exec('DELETE FROM sessions WHERE uid=?', u.id);
        return this.login(u.id as string, { recovery: rec });
      }
      this.fails.delete(k); return this.login(u.id as string, {});
    }
    if (path === 'photo') { // photo de profil : une petite image carrée, préparée par le téléphone ; `data` nul = suppression
      if (!uid) return this.json({ error: 'Reconnecte-toi.' }, 401); const u = this.user(uid), d = b.data === null ? null : typeof b.data === 'string' ? b.data : '', day = pr.dayOf(now);
      if (d !== null && (d.length > PHOTO_MAX || !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(d))) return this.json({ error: 'Cette image ne peut pas être utilisée.' }, 400);
      const n = u.p.shots[0] === day ? u.p.shots[1] : 0; if (d !== null && n >= PHOTO_DAY) return this.json({ error: 'Trop de changements aujourd’hui. Réessaie demain.' }, 429);
      if (d === null) { this.sql.exec('DELETE FROM photos WHERE uid=?', uid); u.p.photo = 0; } else { this.sql.exec('INSERT OR REPLACE INTO photos VALUES(?,?,?)', uid, now, d); u.p.photo = now; u.p.shots = [day, n + 1]; this.count(u, 'photo'); }
      this.save(u); this.send(uid, this.me(uid)); this.tellFriends(uid); const r = this.roomOf(uid); if (r) this.pushRoom(r);
      const run = this.matchOf(uid); if (run) { const i = run.m.slots.findIndex((s) => s.uid === uid); run.m.slots[i].ph = u.p.photo; run.emit({ t: 'photo', s: i, ph: u.p.photo }); } this.kick(now);
      return this.json({ ok: true, v: u.p.photo });
    }
    if (path === 'logout') { if (uid && typeof b.ep === 'string') this.sql.exec('DELETE FROM push WHERE ep=? AND uid=?', b.ep, uid); const t = this.cookie(req); if (t) this.sql.exec('DELETE FROM sessions WHERE h=?', await auth.sha(t)); return this.json({ ok: true }, 200, `pp=; Path=${base}; Max-Age=0; HttpOnly; Secure; SameSite=Strict`); }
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
    if (!u) { const r = this.sql.exec('SELECT id,code,name,created,data FROM users WHERE id=?', id).toArray()[0]; if (!r) throw new Error('Joueur introuvable.'); u = { id, code: r.code as string, name: r.name as string, created: r.created as number, p: this.alone(id, pr.hydrate(JSON.parse(r.data as string))) }; this.users.set(id, u); }
    return u;
  }
  /** Une balle Unique n'appartient qu'au compte inscrit en base ; partout ailleurs elle est retirée. */
  owns(uid: string, ball: string) { return this.sql.exec('SELECT uid FROM solo WHERE ball=?', ball).toArray()[0]?.uid === uid; }
  alone(id: string, p: pr.Profile) { for (const b of BALLS) if (b.solo && p.balls[b.id] && !this.owns(id, b.id)) { delete p.balls[b.id]; if (p.ball === b.id) p.ball = 'atlas'; } return p; }
  /** Petits compteurs des titres secrets. */ count(u: User, k: string) { u.p.odd[k] = (u.p.odd[k] ?? 0) + 1; }
  save(u: User) { discover(u.p); this.sql.exec('UPDATE users SET data=?, seen=? WHERE id=?', JSON.stringify(u.p), Date.now(), u.id); }
  online(uid: string) { return this.ctx.getWebSockets(uid).some((w) => w.readyState === 1); }
  send(uid: string, m: Msg) { const s = JSON.stringify(m); for (const w of this.ctx.getWebSockets(uid)) try { w.send(s); } catch { /* fermé */ } }
  /** Dernière saison ouverte. Au premier geste d'une nouvelle saison, la place mondiale de chacun est relevée, avant que quiconque ne rejoue. */
  sn = 0;
  roll(cur: number) {
    if (this.sn === cur) return; const was = (this.sql.exec('SELECT v FROM meta WHERE k=?', 'saison').toArray()[0]?.v as number) ?? 0; this.sn = cur; if (was >= cur) return;
    if (was) this.sql.exec(`INSERT OR IGNORE INTO sfin(uid,n,place,tot) SELECT r.uid,${was},r.n,r.t FROM (SELECT u.id AS uid, l.season AS s, ROW_NUMBER() OVER (ORDER BY COALESCE(l.rating,${pr.START_ELO}) DESC, COALESCE(l.w,0) DESC, u.created, u.id) AS n, COUNT(*) OVER () AS t FROM users u LEFT JOIN ladders l ON l.uid=u.id AND l.l='${pr.LADDER}') AS r WHERE r.s IS NOT NULL`);
    this.sql.exec('INSERT OR REPLACE INTO meta VALUES(?,?)', 'saison', cur);
  }
  /** Retient le meilleur rang de la saison après une partie classée. */
  track(uid: string, r: pr.LadderRow) { const u = this.user(uid), had = u.p.sp?.peak, n = pr.seasonOf(Date.now()), was = u.p.sp?.n; pr.seasonTrack(u.p, n, r); if (u.p.sp!.peak !== had || was !== n) this.save(u); }
  row(uid: string): pr.LadderRow {
    const l = pr.LADDER;
    const cur = pr.seasonOf(Date.now()); this.roll(cur); const r = this.sql.exec('SELECT * FROM ladders WHERE uid=? AND l=?', uid, l).toArray()[0];
    if (!r) return pr.freshRow();
    const o: pr.LadderRow = { rating: r.rating as number, peak: r.peak as number, w: r.w as number, l: r.x as number, streak: r.streak as number, best: r.best as number };
    if ((r.season as number) < cur) { // nouvelle saison : bilan et récompenses. Ni le classement ni le record ne bougent.
      const n = r.season as number, u = this.user(uid), past = u.p.seasons.filter((s) => s.ladder === l), w = o.w - past.reduce((a, s) => a + s.w, 0), x = o.l - past.reduce((a, s) => a + s.l, 0);
      if (w + x > 0) { const f = this.sql.exec('SELECT place,tot FROM sfin WHERE uid=? AND n=?', uid, n).toArray()[0], peak = pr.seasonTrack(u.p, n, o); pr.closeSeason(u.p, { season: n, ladder: l, rating: o.rating, peak, w, l: x, ...(f ? { n: f.place as number, tot: f.tot as number } : {}) }); }
      delete u.p.sp; this.save(u);
      this.putRow(uid, o);
    }
    return o;
  }
  /** Lignes du classement mondial avec leur vraie place ; `where` choisit lesquelles. Toujours une lecture : la requête commence par SELECT (edge.ts enregistre le reste comme écriture). */
  board(where: string, ...arg: (string | number)[]): Msg[] {
    return this.sql.exec(`SELECT * FROM (SELECT u.id AS uid, COALESCE(l.rating,${pr.START_ELO}) AS rating, COALESCE(l.w,0) AS w, COALESCE(l.x,0) AS x, ROW_NUMBER() OVER (ORDER BY COALESCE(l.rating,${pr.START_ELO}) DESC, COALESCE(l.w,0) DESC, u.created, u.id) AS n FROM users u LEFT JOIN ladders l ON l.uid=u.id AND l.l='${pr.LADDER}') AS r WHERE ${where} ORDER BY n`, ...arg).toArray().map((r) => ({ ...this.mini(r.uid as string), n: r.n, rating: r.rating, w: r.w, l: r.x }));
  }
  putRow(uid: string, o: pr.LadderRow) { this.sql.exec('INSERT OR REPLACE INTO ladders VALUES(?,?,?,?,?,?,?,?,?)', uid, pr.LADDER, pr.seasonOf(Date.now()), o.rating, o.peak, o.w, o.l, o.streak, o.best); }
  /** Prestige : record de points et exploits. */
  prestige(uid: string): number { const u = this.user(uid), n = pr.checkPrestige(u.p, this.row(uid).peak); if (n) this.save(u); return n; }
  me(uid: string): Msg {
    const u = this.user(uid), now = Date.now(); this.prestige(uid); if (pr.refreshMissions(u.p, now)) this.save(u);
    const s = pr.seasonOf(now), g = this.sql.exec('SELECT who,ball FROM gifts WHERE uid=? ORDER BY id LIMIT 1', uid).toArray()[0]; return { t: 'me', v: VERSION, ...(!g ? {} : ballOf(g.ball as string).solo ? { royal: { who: g.who, to: u.name.charAt(0).toUpperCase() + u.name.slice(1) } } : { gift: g.who }), ...this.news(uid), ...(u.p.odd.tuto ? { learn: 1 } : {}), id: uid, code: u.code, name: u.name, created: u.created, p: u.p, rank: this.row(uid), season: { n: s, end: pr.seasonEnd(s) }, loginReady: u.p.login.day !== pr.dayOf(now), bl: this.sql.exec('SELECT b FROM blocks WHERE a=? ORDER BY ts DESC', uid).toArray().map((r) => this.mini(r.b as string)), now, ...(this.env.VAPID_PUB ? { vk: this.env.VAPID_PUB } : {}) };
  }
  // Boutique. Ces trois méthodes ne sont appelées que par pay.ts, une fois la commande vérifiée auprès de Stripe.
  trade(id: string, uid: string, k: Trade['k'], gems: number, coins = 0, cents = 0, seen = 1) { this.sql.exec('INSERT INTO trades VALUES(?,?,?,?,?,?,?,?)', id, uid, k, gems, coins, cents, Date.now(), seen); }
  credit(uid: string, id: string, gems: number, cents: number): boolean { if (this.sql.exec('SELECT 1 FROM trades WHERE id=?', id).toArray().length) return false; const u = this.user(uid); this.trade(id, uid, 'buy', gems, 0, cents, 0); u.p.gems += gems; this.save(u); this.send(uid, this.me(uid)); return true; }
  /** Reprend des diamants, sans jamais descendre sous zéro ; rend ce qui a pu être repris. */
  uncredit(uid: string, id: string, gems: number): number { const u = this.user(uid), n = Math.min(gems, u.p.gems); if (n > 0) { u.p.gems -= n; this.trade(`${id}:${auth.token().slice(0, 8)}`, uid, 'back', -n); this.sql.exec('UPDATE trades SET seen=1 WHERE id=?', id); this.save(u); this.send(uid, this.me(uid)); } return n; }
  recredit(uid: string, id: string, gems: number) { const u = this.user(uid); u.p.gems += gems; this.trade(`${id}:${auth.token().slice(0, 8)}`, uid, 'again', gems); this.save(u); this.send(uid, this.me(uid)); }
  /** Achats crédités dont le joueur n'a pas encore vu l'arrivée. */
  news(uid: string): Msg { const l = this.sql.exec("SELECT id,gems FROM trades WHERE uid=? AND k='buy' AND seen=0 ORDER BY ts LIMIT 5", uid).toArray(); return l.length ? { bought: l } : {}; }
  /** Ce que montrent les écrans de recherche : le vrai portrait, le titre et les points, d'un joueur comme d'un adversaire virtuel. */
  fiche(uid: string) { return { ...this.mini(uid), gr: this.row(uid).rating }; }
  ficheBot(b: Bot) { const q = RIVAL.get(b.id ?? ''), r = ratingOf(b); return { uid: null, name: b.name, avatar: q?.avatar ?? 'libre', ...(q ? { title: botTitle(q.id, q.lvl) } : {}), gr: r, ...(botPres(r) ? { pres: botPres(r) } : {}) }; }
  mini(uid: string) { const u = this.user(uid); return { uid, name: u.name, avatar: u.p.avatar, ...(u.p.photo ? { ph: u.p.photo } : {}), lvl: pr.levelOf(u.p.xp).lvl, title: u.p.title, ...(u.p.pres ? { pres: u.p.pres } : {}) }; }
  friends(uid: string): Msg {
    const rows = this.sql.exec('SELECT a,b,ok FROM friends WHERE a=? OR b=?', uid, uid).toArray(), list: Msg[] = [], asks: Msg[] = [], sent: Msg[] = [];
    for (const r of rows) { const o = (r.a === uid ? r.b : r.a) as string, m = this.mini(o); if (r.ok) list.push({ ...m, ...this.status(o), ...(this.rings(o, 'i') ? { nt: 1 } : {}), on: this.lastOn(o), duo: this.duo(uid, o), last: this.lastWith(uid, o)?.mode ?? null, un: this.unread(uid, o), lm: (this.sql.exec('SELECT MAX(ts) AS t FROM dm WHERE k=?', [uid, o].sort().join('|')).one().t as number) ?? 0 }); else if (r.b === uid) asks.push(m); else sent.push(m); }
    const ord = ['free', 'room', 'play', 'off']; list.sort((a, b) => ord.indexOf(a.st as string) - ord.indexOf(b.st as string)); return { t: 'friends', list, asks, sent };
  }
  /** Messages non lus venant d'un ami. */
  unread(uid: string, f: string) { return this.sql.exec('SELECT COUNT(*) AS n FROM dm WHERE k=? AND b=? AND id>COALESCE((SELECT id FROM dmr WHERE uid=? AND f=?),0)', [uid, f].sort().join('|'), uid, uid, f).one().n as number; }
  read(uid: string, f: string, id: number) { const c = (this.sql.exec('SELECT id FROM dmr WHERE uid=? AND f=?', uid, f).toArray()[0]?.id as number) ?? 0; if (id > c) this.sql.exec('INSERT OR REPLACE INTO dmr VALUES(?,?,?)', uid, f, id); }
  ami(a: string, b: string) { return this.sql.exec('SELECT ok FROM friends WHERE ok=1 AND ((a=? AND b=?) OR (a=? AND b=?))', a, b, b, a).toArray().length > 0; }
  /** L'un des deux a bloqué l'autre : plus aucune interaction entre eux, sans jamais dire pourquoi. */
  mur(a: string, b: string) { return this.sql.exec('SELECT a FROM blocks WHERE (a=? AND b=?) OR (a=? AND b=?)', a, b, b, a).toArray().length > 0; }
  /** `f` accepte-t-il que `uid` l'invite (i), ou regarde ses parties et ses replays (w) ? Ses amis le peuvent toujours ; les autres selon son réglage. */
  peut(uid: string, f: string, k: 'i' | 'w') { return f === uid || this.ami(uid, f) || (!this.user(f).p.priv?.[k] && !this.mur(uid, f)); }
  /** Signalements à remettre au responsable du jeu (edge.ts les range à part). */
  plaintes: Plainte[] = [];
  friendIds(uid: string): string[] { return this.sql.exec('SELECT a,b FROM friends WHERE ok=1 AND (a=? OR b=?)', uid, uid).toArray().map((r) => (r.a === uid ? r.b : r.a) as string); }
  /** Statut réel : disponible, dans un salon (avec son code s'il reste une place), en partie, hors ligne. */
  status(uid: string): { st: 'free' | 'room' | 'play' | 'off'; code: string | null; mode: string | null; /** partie en cours, observable */ live?: boolean; /** en tournoi (1) ou en Ligue (2) */ tr?: number } {
    if (!this.online(uid)) return { st: 'off', code: null, mode: null }; const r = this.roomOf(uid), m = this.matchOf(uid);
    const t = r?.tour ? this.tours.get(r.tour) : null; if (m || (r && this.inTour(uid, t))) return { st: 'play', code: null, mode: m?.m.mode ?? 'tour', live: !!m, ...(t && this.inTour(uid, t) ? { tr: t.lig ? 2 : 1 } : {}) };
    if (t && !t.done) return { st: 'free', code: null, mode: null }; // éliminé : on peut l'inviter ailleurs
    return r ? { st: 'room', code: r.kind === 'friendly' && !r.match && this.free(r) ? r.code : null, mode: r.mode } : { st: 'free', code: null, mode: null };
  }
  lastWith(uid: string, f: string): { mode: Mode; bo: number; std: boolean; team: boolean } | null { const r = this.sql.exec('SELECT m.data FROM mp x JOIN mp y ON x.id=y.id JOIN matches m ON m.id=x.id WHERE x.uid=? AND y.uid=? ORDER BY x.ts DESC LIMIT 1', uid, f).toArray()[0]; if (!r) return null; const d = JSON.parse(r.data as string); return { mode: d.mode, bo: d.bo, std: d.std, team: !!d.comp }; }
  /** Prévient les amis dès qu'un statut change réellement. */
  presence() { const all = new Set(this.ctx.getWebSockets().map((w) => (w.deserializeAttachment() as { uid: string } | null)?.uid).filter((x): x is string => !!x)); for (const u of [...all, ...this.shown.keys()]) { const s = JSON.stringify(this.status(u)); if (this.shown.get(u) === s) continue; if (s.includes('"off"')) this.shown.delete(u); else this.shown.set(u, s); this.tellFriends(u); } }
  /** Dernière présence réelle d'un joueur, en ms : son dernier signe de vie. */
  lastOn(uid: string): number { return this.online(uid) ? Date.now() : this.user(uid).p.on ?? (this.sql.exec('SELECT seen FROM users WHERE id=?', uid).one().seen as number); }
  tellFriends(uid: string) { for (const f of this.friendIds(uid)) if (this.online(f)) this.send(f, this.friends(f)); }

  // ================================================================ notifications push
  /** Le joueur a-t-il le jeu sous les yeux ? Un téléphone verrouillé ou une application fermée brutalement cesse de donner signe de vie. */
  here(uid: string, now = Date.now()) { return this.ctx.getWebSockets(uid).some((w) => w.readyState === 1 && !this.hidden.has(w) && now - (this.seen.get(w) ?? 0) < 7000); }
  /** Cet ami peut-il être prévenu jeu fermé ? */
  rings(uid: string, k: Kind) { return !!this.env.VAPID_PUB && this.sql.exec('SELECT ep FROM push WHERE uid=? AND w LIKE ? LIMIT 1', uid, `%${k}%`).toArray().length > 0; }
  /** Prévient le téléphone d'un joueur. S'il a le jeu ouvert, on vérifie d'abord, quelques secondes plus tard, qu'il l'a vraiment. */
  ring(uid: string, n: Ring, now = Date.now()) {
    if (!this.rings(uid, n.k)) return; const id = `${n.k}|${uid}|${n.from}|${n.code ?? n.id ?? ''}`, gap = n.k === 'f' ? 6e5 : 2e4; for (const [k, t] of this.rung) if (now - t > 6e5) this.rung.delete(k);
    if (now - (this.rung.get(id) ?? 0) < gap) return; this.rung.set(id, now); this.held = this.held.filter((h) => h.uid !== uid || h.n.k !== n.k || h.n.from !== n.from); // la plus récente remplace celle qui attendait
    if (this.here(uid, now)) this.held.push({ uid, n, at: now + 14e3 }); else this.push(uid, n, now);
  }
  release(now = Date.now()) { const l = this.held; this.held = []; for (const h of l) if (!this.here(h.uid, now)) this.push(h.uid, h.n, now); else if (now < h.at) this.held.push(h); }
  /** Plus rien à annoncer si le message a été lu, la demande traitée ou l'invitation close. */
  push(uid: string, n: Ring, now: number) {
    const who = this.user(n.from).name, all = this.friendIds(uid).reduce((a, f) => a + this.unread(uid, f), 0); let t = who, b = '', go = '', ttl = 259200;
    if (n.k === 'm') { const c = this.unread(uid, n.from); if (!c) return; b = (n.txt!.length > 140 ? n.txt!.slice(0, 139) + '…' : n.txt!) + (c > 1 ? ` (${c} non lus)` : ''); go = 'm:' + n.from; }
    else if (n.k === 'f') { if (!this.sql.exec('SELECT a FROM friends WHERE a=? AND b=? AND ok=0', n.from, uid).toArray().length) return; t = 'Demande d’ami'; b = who + ' veut t’ajouter en ami.'; go = 'f'; }
    else { const v = this.invOf(uid, n.from, now); if (!v || v.code !== n.code) return; t = v.rematch ? who + ' veut sa revanche' : `${who} t’invite`; b = v.lig ? 'Rejoins sa Ligue 2v2.' : v.mode === 'tour' ? 'Rejoins son tournoi.' : v.team ? `Rejoins son équipe en ${LABEL[v.mode]}.` : `Rejoins la partie (${LABEL[v.mode]}).`; go = 'i:' + v.code; ttl = Math.floor((v.ts + INV_MS - now) / 1000); }
    const tag = n.k + ':' + n.from, topic = tag.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 32), body = { id: `${tag}:${n.id ?? n.code ?? now}`, t, b, tag, go, n: all, exp: now + ttl * 1000 };
    for (const s of this.sql.exec('SELECT ep,k,a FROM push WHERE uid=? AND w LIKE ?', uid, `%${n.k}%`).toArray()) this.outbox.push({ sub: s as never, body, ttl, topic });
  }
  /** L'application passe à l'arrière-plan ou revient à l'écran. */
  away(ws: WebSocket, on: boolean, now = Date.now()) { if (on) { this.hidden.add(ws); this.release(now); return; } this.hidden.delete(ws); this.seen.set(ws, now); const uid = (ws.deserializeAttachment() as { uid: string }).uid; this.invites(uid, now); }
  /** Une invitation vaut dix minutes, tant que son auteur attend dans un salon où il reste une place. */
  invOf(uid: string, from: string, now: number): { mode: Room['mode']; team: boolean; lig?: boolean; rematch?: boolean; code: string; ts: number } | null {
    const v = this.sql.exec('SELECT * FROM inv WHERE t=? AND f=?', uid, from).toArray()[0], r = v && this.rooms.get(v.code as string); if (!v) return null;
    if (!r || now - (v.ts as number) > INV_MS || !this.free(r) || !r.seats.some((s) => s?.uid === from) || r.seats.some((s) => s?.uid === uid) || !this.peut(from, uid, 'i')) { this.sql.exec('DELETE FROM inv WHERE t=? AND f=?', uid, from); return null; }
    return { ...JSON.parse(v.data as string), code: v.code, ts: v.ts as number };
  }
  /** Invitations encore ouvertes que le joueur n'a pas pu voir : le jeu était fermé. */
  invites(uid: string, now: number) { for (const { f } of this.sql.exec('SELECT f FROM inv WHERE t=? AND seen=0', uid).toArray()) { const v = this.invOf(uid, f as string, now); if (!v) continue; this.sql.exec('UPDATE inv SET seen=1 WHERE t=? AND f=?', uid, f); this.send(uid, { t: 'invite', from: this.mini(f as string), code: v.code, mode: v.mode, team: v.team, ...(v.lig ? { lig: true } : {}), ...(v.rematch ? { rematch: true } : {}) }); } }
  call(uid: string, f: string, r: Room, now: number, rematch = false) {
    const m = { mode: r.mode, team: !!r.opts.comp, ...(r.opts.lig ? { lig: true } : {}), ...(rematch ? { rematch } : {}) }, here = this.here(f, now); this.sql.exec('INSERT OR REPLACE INTO inv VALUES(?,?,?,?,?,?)', f, uid, r.code, now, here ? 1 : 0, JSON.stringify(m));
    const ami = this.ami(uid, f); if (here || !ami) this.send(f, { t: 'invite', from: this.mini(uid), code: r.code, ...m }); if (ami) this.ring(f, { k: 'i', from: uid, code: r.code }, now);
  }

  // ================================================================ connexions
  connected(uid: string, ws: WebSocket) {
    const now = Date.now(), first = this.ctx.getWebSockets(uid).filter((w) => w.readyState === 1).length < 2, off = this.offAt.get(uid); this.seen.set(ws, now); ws.send(JSON.stringify(this.eventMsg())); ws.send(JSON.stringify(this.me(uid))); ws.send(JSON.stringify(this.friends(uid)));
    const r = this.roomOf(uid); if (r) { ws.send(JSON.stringify(this.roomMsg(r))); this.pushRoom(r); }
    const m = this.matchOf(uid), w = this.runs.get(this.watch.get(uid)?.mid ?? ''); if (m) { m.presence(uid, true, now); ws.send(JSON.stringify({ t: 'match', m: this.view(m.m), now })); this.dirty.add(m.m.id); } else if (w) ws.send(JSON.stringify({ t: 'match', m: this.view(w.m), now }));
    // Une coupure réseau brève n'est pas une nouvelle arrivée : on n'annonce qu'après deux minutes d'absence.
    if (first && (!off || now - off > 120e3)) for (const f of this.friendIds(uid)) if (this.online(f)) this.send(f, { t: 'friendOn', who: this.mini(uid) });
    this.offAt.delete(uid); this.invites(uid, now); this.kick(now);
  }
  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    const now = Date.now(), uid = (ws.deserializeAttachment() as { uid: string }).uid; this.seen.set(ws, now);
    if (typeof raw !== 'string' || raw.length > 2000) return;
    const q = this.rate.get(ws) ?? { t: now, n: 0 }; if (now - q.t > 1000) { q.t = now; q.n = 0; } q.n++; this.rate.set(ws, q); if (q.n > 40) { if (q.n > 400) ws.close(4008, 'débit'); return; }
    let m: Msg; try { m = JSON.parse(raw); } catch { return; }
    if (m.t === 'bye') { ws.close(1000, 'bye'); this.gone(ws); return; }
    if (m.t === 'away') { this.away(ws, !!m.on); return; }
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
    const now = Date.now(), u = this.user(uid); this.offAt.set(uid, now); u.p.on = Math.min(now, this.seen.get(ws) ?? now); this.save(u); this.queue = this.queue.filter((q) => { if (!q.uids.includes(uid)) return true; for (const o of q.uids) if (o !== uid) this.send(o, { t: 'queue', on: null }); return false; });
    this.matchOf(uid)?.presence(uid, false, now); const r = this.roomOf(uid); if (r) { r.ready = r.ready.filter((x) => x !== uid); this.pushRoom(r); }
    this.kick(now);
  }

  // ================================================================ salons
  roomOf(uid: string) { for (const r of this.rooms.values()) if (r.seats.some((s) => s?.uid === uid)) return r; return null; }
  matchOf(uid: string) { for (const r of this.runs.values()) if (r.m.slots.some((s) => s.uid === uid && !s.left)) return r; return null; }
  /** Reste-t-il une place à prendre ? En compétition, seule une équipe est composée de joueurs invités. */
  free(r: Room) { return r.opts.comp ? r.seats.filter((s) => s).length < (TEAM[r.mode] ?? 1) : r.seats.some((s) => !s); }
  roomMsg(r: Room): Msg { const h = r.seats.filter((s) => s) as { uid: string }[], t = r.tour ? this.tours.get(r.tour) : null; return { t: 'room', room: { ...r, seats: r.seats.map((s) => s && { ...this.fiche(s.uid), on: this.online(s.uid) }), tour: t ? this.tourView(t) : null, duo: r.opts.comp && TEAM[r.mode] ? { ...(h.length === 2 ? this.duo(h[0].uid, h[1].uid) : {}), elo: Math.round(pr.teamElo(h.map((x) => this.row(x.uid).rating))) } : null } }; }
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
    if (mode === 'tour' && (m.lig === undefined ? d.lig : m.lig === true)) Object.assign(o, { lig: true, size: LIG_TEAMS, team: 2 });
    if (cur?.comp || m.comp === true) { const ev = o.pool === 'event'; Object.assign(o, { comp: true, std: false, powers: true, mort: true, course: ev ? o.course : null }); }
    if (cur?.sem) o.sem = cur.sem;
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
      const live = m.slots.filter((s) => s.uid && !s.left).map((s) => s.uid!), team = (t: number) => m.slots.filter((s) => s.team === t && s.uid && !s.left).map((s) => s.uid!), all = room?.parties ?? [...new Set(m.slots.map((s) => s.team))].map(team), others = all.filter((p) => !p.includes(uid)).map((p) => p.filter((u) => live.includes(u) && this.online(u))).filter((p) => p.length), msg = { t: 'void', mid: m.id, by: this.user(uid).name };
      for (const u of live) if (u !== uid) this.send(u, msg); for (const u of this.eyes(m.id)) { this.watch.delete(u); this.send(u, msg); }
      const ev = room?.opts.pool === 'event' ? { course: room.opts.course } : undefined, qm = m.sem ? this.semQueue(m.sem) : (m.mode as QMode);
      if (room) { room.match = null; if (m.kind === 'ranked' || others.length) for (const u of live) { this.leaveRoom(u); this.send(u, { t: 'room', room: null }); } else this.pushRoom(room); }
      if (m.mode !== 'solo') for (const p of others) this.enqueue({ mode: qm, uids: p, ts: now - 2000, room: null, ...(ev ? { ev } : {}) }); // ils ont déjà attendu : tous les niveaux leur sont ouverts
    }
    // Un tournoi parti au même instant : on en sort, son équipe joue sans lui.
    const run = room?.tour ? this.tours.get(room.tour) : null; if (!r && run && !run.done && room) { this.leaveRoom(uid); this.send(uid, { t: 'room', room: null }); }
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
    // Une Ligue ouverte à temps peut attendre un ami ; en relancer une demande qu'elle soit de nouveau ouverte.
    if (r.opts.lig && !this.ligOn(now) && (r.tour || now - r.ts > 15 * 6e4)) return this.ligWait(now);
    if (r.mode === 'tour') return this.startTour(r, now);
    const seats = r.seats, n = r.mode === 'solo' ? 1 : ROUNDS, used = new Set<string>();
    const hum = seats.filter((x) => x).map((x) => x!.uid), lv = this.level(hum, r.opts), fixed = (r.opts.lvl ?? -1) >= 0, side = (i: number) => teamOf(r.mode, i), team = !!TEAM[r.mode], mates = new Set(team ? seats.flatMap((x, i) => (x ? [side(i)] : [])) : []), draws = [0, 1].map(() => (team ? pr.teamDraw(lv, TEAM[r.mode]!, Math.random) : []));
    // En équipe, chaque adversaire virtuel a son propre niveau, parfois très loin du nôtre. En 1v1 aussi, il est parfois bien plus fort ou bien plus faible.
    const sem = r.opts.sem, slots = this.varied(seats.map((s, i) => this.slot(s ? s.uid : null, side(i), r.opts, s ? null : this.rival(fixed ? lv : !team ? lv + pr.spreadElo(Math.random) : mates.has(side(i)) ? pr.mateDraw(lv, Math.random) : draws[side(i)].pop()!, used, hum))), r.opts.std).map((s) => (sem ? semSlot(sem, s) : s));
    const m = newMatch({ id: auth.token().slice(0, 12), room: r.code, mode: r.mode as Mode, kind: r.kind, ...(r.opts.comp ? { comp: true } : {}), ...(sem ? { sem } : {}), mort: r.opts.mort !== false, std: r.opts.std, bo: n, slots, courses: r.kind === 'daily' ? [this.dailyCourse(now)] : sem === 'precision' ? shuffle([...TARGETS]).slice(0, 3) : pickCourses(n, r.opts.course, Math.random, sem === 'murs' ? { id: 'murs', courses: MURS, mix: [0, 0], only: true } : poolAt(now, r.opts.pool === 'event'), slots.length) });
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
  /** Niveau visé pour les adversaires virtuels : le classement de ceux qui jouent, en moyenne d'équipe. Seul l'entraînement permet de le choisir. */
  level(uids: string[], o: Opts): number {
    if ((o.lvl ?? -1) >= 0) return TRAIN_ELO[o.lvl!]; if (!uids.length) return pr.START_ELO; return pr.teamElo(uids.map((u) => this.row(u).rating));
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
  /** Ses cinq dernières parties, avec l'adversaire, le score et les points gagnés ou perdus. */
  /** Trois dernières parties terminées, avec leur replay quand le terrain et la physique n'ont pas changé depuis. */
  last3(uid: string) { const films = new Map(this.sql.exec('SELECT id,data FROM films WHERE uid=? AND kind=0 ORDER BY ts DESC LIMIT 6', uid).toArray().map((r) => [(r.id as string).split('.')[0], { id: r.id as string, ok: valid(JSON.parse(r.data as string)) }])); return this.last(uid, 3).map((d) => { const s = d.slots.find((x: Slot) => x.uid === uid), [win, a, b] = this.score(d, s.team, !s.quit); return { win, a, b, mode: d.mode, kind: d.kind, vs: d.slots.filter((o: Slot) => o.team !== s.team).map((o: Slot) => o.name).join(', '), vl: d.slots.filter((o: Slot) => o.team !== s.team).map((o: Slot) => ({ uid: o.uid, name: o.name })), d: d.deltas?.[uid]?.d ?? null, ts: d.ts, f: films.get(d.id)?.ok ? films.get(d.id)!.id : null }; }); }
  /** Ce que `uid` voit de la présence et des parties de `f`. Le code du salon et l'heure de dernière connexion restent entre amis. */
  vu(uid: string, f: string, ami: boolean): Msg {
    if (this.mur(uid, f)) return {}; const s = this.status(f), w = this.peut(uid, f, 'w'); return { now: ami || f === uid ? { ...s, on: this.lastOn(f), ...(this.rings(f, 'i') ? { nt: 1 } : {}) } : { st: s.st, ...(s.tr ? { tr: s.tr } : {}), ...(s.live && w ? { live: true } : {}) }, ...(w ? { last: this.last3(f) } : { clos: 1 }), ...(f !== uid && this.peut(uid, f, 'i') ? { inv: 1 } : {}), ...(ami ? { duo: this.duo(uid, f), avec: this.lastWith(uid, f)?.mode ?? null } : {}) };
  }
  recentBot(id: string): Recent[] { return [...this.sql.exec('SELECT data FROM bm WHERE bot=? ORDER BY ts DESC LIMIT 5', id).toArray().map((r) => JSON.parse(r.data as string) as Recent).filter((r) => r[1] + r[2] < 4), ...(RIVAL.get(id)?.rec ?? [])].slice(0, 5); }
  /** Les adversaires virtuels ont eux aussi un historique : celui de leurs matchs réellement joués. */
  logBots(m: Match, now: number) { for (const s of m.slots) if (s.bot?.id) { this.sql.exec('INSERT INTO bm VALUES(?,?,?)', s.bot.id, now, JSON.stringify(this.score(m, s.team))); this.sql.exec('DELETE FROM bm WHERE bot=? AND ts<(SELECT MIN(ts) FROM (SELECT ts FROM bm WHERE bot=? ORDER BY ts DESC LIMIT 6))', s.bot.id, s.bot.id); } }
  /** Force et Précision affichées, et leur traduction physique : le même calcul pour un joueur et pour un adversaire virtuel. */
  force(st: StatLevels, ball?: string, lvl = 1): Pick<Slot, 'st' | 'P'> { return { st, P: ball ? params(st, passives(ball, lvl)) : STANDARD }; }
  /** Jamais deux fois la même balle dans une partie : un adversaire virtuel en sort alors une autre de sa collection. */
  varied(slots: Slot[], std: boolean): Slot[] {
    const used = new Set(slots.filter((s) => s.uid).map((s) => s.ball));
    return slots.map((s) => { if (s.uid) return s; const q = RIVAL.get(s.bot?.id ?? ''), own = [s.ball, ...(q?.balls ?? [])], rar = ballOf(s.ball).rar, id = own.find((b) => !used.has(b)) ?? BALLS.find((b) => b.rar === rar && !b.solo && !used.has(b.id))?.id ?? s.ball; used.add(id); return id === s.ball || !q ? s : { ...s, ball: id, ...this.force(std ? STD : statsOf(q.up, id, q.blvl), std ? undefined : id, q.blvl) }; });
  }
  slot(uid: string | null, team: number, o: Opts, bot: Bot | null): Slot {
    if (uid) { const u = this.user(uid), p = u.p; return { uid, name: u.name, avatar: p.avatar, ...(p.photo ? { ph: p.photo } : {}), victory: p.victory, ball: p.skin || p.ball, lvl: p.balls[p.ball]?.lvl ?? 1, team, gr: this.row(uid).rating, ...(this.row(uid).streak > 1 ? { ws: this.row(uid).streak } : {}), pl: pr.levelOf(p.xp).lvl, title: p.title, ...(p.pres ? { pres: p.pres } : {}), rec: this.recent(uid), ...this.force(o.std ? STD : statsOf(p.up, p.ball, p.balls[p.ball]?.lvl ?? 1), o.std ? undefined : p.ball, p.balls[p.ball]?.lvl ?? 1), powers: o.powers ? p.powers : [], ...(this.online(uid) ? {} : { away: Date.now() }) }; }
    // Un adversaire virtuel n'a que les cartes d'un joueur de son niveau.
    const b = bot!, q = RIVAL.get(b.id ?? '') ?? RIVALS.reduce((x, y) => (Math.abs(y.r - ratingOf(b)) < Math.abs(x.r - ratingOf(b)) ? y : x)), own = POWER_IDS.filter((id) => POWERS[id].lvl <= q.lvl && !['prisme', 'retour', 'chronos'].includes(id) && (id !== 'ancrage' || q.lvl > 4)), mix = shuffle([...own]), pw: PowerId[] = own.length > 1 ? mix.filter((id, i) => !precious(id) || !mix.slice(0, i).some(precious)) : [...own, 'ancrage'];
    return { uid: null, name: b.name, avatar: q.avatar, ball: q.ball, lvl: q.blvl, team, gr: ratingOf(b), pl: q.lvl, title: botTitle(q.id, q.lvl), rec: this.recentBot(q.id), ...(botPres(q.r) ? { pres: botPres(q.r) } : {}), bot: { diff: b.diff, profile: b.profile, r: b.r, id: q.id }, ...this.force(o.std ? STD : statsOf(q.up, q.ball, q.blvl), o.std ? undefined : q.ball, q.blvl), powers: o.powers ? pw.slice(0, 2) : [] };
  }

  /** Chacun entre avec ses cartes. À l'entraînement, elles ne se dépensent pas. Un adversaire virtuel en a peu, et rarement les plus rares. Une carte précieuse ne sert qu'une fois par partie. */
  deal(m: Match) {
    if (m.kind !== 'training') for (const s of m.slots) if (s.powers.length) s.have = s.powers.map((id) => Math.min(precious(id) ? 1 : 9, s.uid ? this.user(s.uid).p.stock[id] ?? 0 : Math.random() < [0.95, 0.85, 0.6, 0.3, 0.15, 0.08][POWERS[id].rar] ? 3 : 0));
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
    wake = Math.min(wake, this.queueWake(now));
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
    // Même calcul partout : 1v1, 2v2, 3v3 et chaque match de tournoi. Parties privées et entraînement ne comptent pas.
    if (podium(m)) { const at = this.places(m); m.place = m.wins.map((_, t) => at[m.slots.findIndex((s) => s.team === t)]); } // un joueur parti passe derrière ceux qui sont restés, partout pareil
    if (m.sem) { /* règle à part : le classement ne bouge pas */ } else if ((m.comp || m.kind === 'tour' || m.kind === 'ranked') && m.wins.length === 2) this.settle(m, deltas); else if (m.mode === 'ffa' && (m.comp || m.kind === 'ranked')) this.settle4(m, deltas);
    let story: Film | undefined;
    for (const { s, i } of humans) {
      const u = this.user(s.uid!), p = u.p, g = pr.noGains(), won = m.winner === s.team, quit = (!!s.left || !!s.relay) && !m.gone?.includes(s.team); gains[u.id] = g;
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
          pr.grant(p, g, { xp: Math.round((18 + [32, 16, 8, 0][place] + 5 * fins.length + 20 * hio + (real ? 12 : 0)) * k), coins: Math.round((14 + [30, 15, 8, 0][place] + 4 * fins.length + 15 * hio) * k), chest: m.mode === 'ffa' && (m.comp || m.kind === 'ranked') ? (p.chests.length < MAX_CHESTS ? pr.ffaChest(this.places(m)[i], Math.random) : undefined) : won && p.chests.length < MAX_CHESTS && Math.random() < (m.bo > 1 ? 0.6 : 0.35) ? pr.dropChest(Math.random) : undefined });
          // Butin d'équipe : un coffre de cuivre toutes les trois victoires en 3v3 classé.
          if (m.mode === 'trio' && won && (m.comp || m.kind === 'ranked') && ++p.crew >= pr.CREW) { p.crew = 0; if (p.chests.length < MAX_CHESTS) pr.grant(p, g, { chest: 2 }); else pr.grant(p, g, { gems: 5 }); }
          pr.track(p, now, { play: 1, trio: m.mode === 'trio' ? 1 : 0, trioWin: m.mode === 'trio' && won ? 1 : 0, win: won ? 1 : 0, fin: fins.length, bounce: m.balls[i].bounces, friend: real ? 1 : 0, power: m.balls[i].used, under: fins.filter((o) => o.shots <= 2).length });
          if (m.sem && m.sem === semOf(now).id) semAdvance(p, g, now, semPoints(won, m.sem === 'survie' && place === 1), won);
          else if (m.kind === 'tour' && !m.lig && semOf(now).id === 'coupe' && m.wins.length === 2 && m.mode === 'duel') semAdvance(p, g, now, semPoints(won), won);
          const e = activeEvent(Math.min(now, m.t0)); if (e) { const pts = matchPoints(e, m, i), snowy = pts > 0 || m.results.some((r) => baseId(r.course) === 'lac'); advance(e, p, g, pts, { evwin: won && snowy ? 1 : 0, duowin: won && m.mode === 'duo' ? 1 : 0, hio }); this.addEv(e, u.id, pts, won, 1, now); g.ev = pts; }
        }
      }
      if (played && !quit) { const today = pr.dayOf(now); if (p.odd.day !== today) { p.odd.day = today; p.odd.today = 0; } p.odd.today++; try { const foes = m.slots.filter((o) => o.team !== s.team).map((o) => o.gr ?? (o.uid ? this.row(o.uid).rating : ratingOf(o.bot!))), after = this.row(u.id).rating, d = deltas[u.id]?.d ?? 0; const F = facts((story ??= filmOf(m, i, now)), i, { win: won, used: m.balls[i].used, gap: Math.max(...foes) - (after - d), elo: d ? after : 1, now, title: p.title }), h = F.shots.filter((c) => c.holed); discover(p, F); pr.track(p, now, { bank: h.filter((c) => c.bounces >= 2).length, soft: h.filter((c) => c.p < 20).length, ace: F.hio, long: h.filter((c) => c.d0 > 250).length, splash: F.shots.reduce((a, c) => a + c.sunk, 0), above: won && F.gap > 0 ? 1 : 0, pure: won && !F.used ? 1 : 0, squad: won && F.mate ? 1 : 0, comeback: won && behind(F) ? 1 : 0 }); } catch (e) { console.error('titres', e); } }
      pr.checkAch(p, g, now); this.save(u);
    }
    const sum = { id: m.id, ts: now, mode: m.mode, kind: m.kind, ...(m.lig ? { lig: true } : {}), ...(m.sem ? { sem: m.sem, gone: m.gone } : {}), std: m.std, bo: m.bo, comp: !!m.comp, wins: m.wins, winner: m.winner, results: m.results, v: 4, mort: !!m.mort, place: m.place ?? null, tie: m.tie ?? null, slots: m.slots.map((s) => ({ uid: s.uid, name: s.name, avatar: s.avatar, ...(s.ph ? { ph: s.ph } : {}), ball: s.ball, team: s.team, pl: s.pl, gr: s.gr, title: s.title, victory: s.victory ?? null, bot: s.bot ?? null, quit: !!s.uid && (!!s.left || !!s.relay) && !m.gone?.includes(s.team) })), deltas };
    if (played) this.logBots(m, now);
    if (played && humans.length) { this.sql.exec('INSERT OR REPLACE INTO matches VALUES(?,?,?)', m.id, now, JSON.stringify(sum)); for (const { s } of humans) this.sql.exec('INSERT OR REPLACE INTO mp VALUES(?,?,?)', s.uid!, m.id, now); }
    if (played && m.film?.length && m.mode !== 'solo') for (const { s, i } of humans) this.shelve(s.uid!, m, i, now);
    for (const { s } of humans) { const n = this.prestige(s.uid!); if (n && gains[s.uid!]) gains[s.uid!].pres = n; }
    for (const { s } of humans) { if (!s.left) this.send(s.uid!, { t: 'end', sum, gains: gains[s.uid!], tour: m.tour ?? null }); this.send(s.uid!, this.me(s.uid!)); }
    if (m.tour) { const t = this.tours.get(m.tour); if (t) { const st = t.stages.length - 1, i = t.stages[st].findIndex((p) => p.match === m.id); if (i >= 0) this.tourResult(t.id, st, i, m, now); } }
    for (const u of this.eyes(m.id)) { const w = this.watch.get(u)!, t = m.tour ? this.tours.get(m.tour) : null, more = !!t && !t.done && m.slots.some((s) => s.uid === w.f && !s.left && (!!t.lig || s.team === m.winner)); if (!more) this.watch.delete(u); this.send(u, { t: 'wend', sum, more }); }
    if (!m.tour && room) { room.match = null; if (room.kind === 'ranked') { room.kind = 'friendly'; } if (room.kind === 'daily') { this.rooms.delete(room.code); this.drop('room', room.code); for (const s of room.seats) if (s) this.send(s.uid, { t: 'room', room: null }); } else this.pushRoom(room); }
  }
  /** Classement après une rencontre : la force moyenne des deux camps décide des points, les mêmes pour toute l'équipe. Un joueur parti ou remplacé par un bot perd. */
  settle(m: Match, out: Record<string, Delta>) {
    const quit = (s: Slot) => !!s.left || !!s.relay, rows = m.slots.map((s) => (s.uid ? this.row(s.uid) : null)), side = [0, 1].map((t) => pr.teamElo(m.slots.flatMap((s, i) => (s.team === t ? [rows[i]?.rating ?? ratingOf(s.bot!)] : [])))), damp = this.damp(m);
    const part = m.slots.map(() => 1); for (const t of [0, 1]) { const q = m.slots.flatMap((s, i) => (s.team === t && rows[i] ? [i] : [])); pr.teamShares(q.map((i) => rows[i]!.rating)).forEach((x, k) => { part[q[k]] = x; }); }
    m.slots.forEach((s, i) => {
      const r = rows[i], a = side[s.team], b = side[1 - s.team]; if (!r) return;
      const won = !quit(s) && (m.winner === s.team || m.slots.filter((o) => o.team !== s.team).every(quit)), was = r.rating;
      if (m.winner < 0 && !quit(s) && !won) return; // égalité : ni points, ni série perdue
      const d0 = pr.eloDelta(m.mode, a, b, won, damp), d = Math.sign(d0) * Math.min(pr.MAX_GAIN, Math.max(1, Math.round(Math.abs(d0) * (won ? part[i] : 2 - part[i])))), extra = won ? pr.bonusFor(Math.max(0, r.streak) + 1, d, damp) : 0;
      pr.applyRow(r, d + extra, won); this.putRow(s.uid!, r); this.track(s.uid!, r); out[s.uid!] = { d: r.rating - was, r: r.rating, ...(extra ? { b: extra } : {}), ...(r.streak > 1 ? { s: r.streak } : {}), ...(won && damp === 1 && pr.upset(a, b) ? { x: 1 } : {}) };
    });
    // Deux amis ensemble : on retient leurs victoires et leurs défaites communes.
    if (m.mode === 'duo') for (const t of [0, 1]) { const q = m.slots.filter((s) => s.team === t && s.uid); if (q.length !== 2) continue; const p = this.duo(q[0].uid!, q[1].uid!); pr.applyRow(p, 0, m.winner === t); this.putDuo(p); }
  }
  /** Places du Chacun pour soi, de 0 à 3 : un joueur parti ou remplacé par un bot passe derrière tous les autres. */
  places(m: Match): number[] { const n = m.slots.map((s, i) => i).sort((a, b) => Number(!!m.slots[a].left || !!m.slots[a].relay) - Number(!!m.slots[b].left || !!m.slots[b].relay) || (m.place?.[m.slots[a].team] ?? 3) - (m.place?.[m.slots[b].team] ?? 3)); return m.slots.map((_, i) => n.indexOf(i)); }
  /** Chacun pour soi : les deux premiers prennent leurs points aux deux derniers. Seul le premier fait avancer sa série ; le deuxième garde la sienne. */
  settle4(m: Match, out: Record<string, Delta>) {
    const at = this.places(m), rows = m.slots.map((s) => (s.uid ? this.row(s.uid) : null)), l = [0, 1, 2, 3].map((p) => { const i = at.indexOf(p); return rows[i]?.rating ?? ratingOf(m.slots[i].bot!); }), damp = this.damp(m), gain = pr.ffaDeltas(l, damp);
    m.slots.forEach((s, i) => {
      const r = rows[i], p = at[i]; if (!r) return; const was = r.rating, d = gain[p], extra = p === 0 ? pr.bonusFor(Math.max(0, r.streak) + 1, d, damp) : 0;
      if (p === 1) { r.rating += d; r.peak = Math.max(r.peak, r.rating); } else pr.applyRow(r, d + extra, p === 0);
      this.putRow(s.uid!, r); this.track(s.uid!, r); out[s.uid!] = { d: r.rating - was, r: r.rating, ...(extra ? { b: extra } : {}), ...(p === 0 && r.streak > 1 ? { s: r.streak } : {}) };
    });
  }
  /** Les mêmes joueurs qui se retrouvent sans cesse face à face jouent pour de moins en moins de points : impossible de s'échanger des victoires. */
  damp(m: Match): number {
    const h = m.slots.filter((s) => s.uid), since = Date.now() - 864e5; let k = 1;
    for (const a of h) for (const b of h) if (a.team < b.team) {
      const n = this.sql.exec('SELECT g.data FROM mp x JOIN mp y ON x.id=y.id JOIN matches g ON g.id=x.id WHERE x.uid=? AND y.uid=? AND x.ts>? LIMIT 60', a.uid!, b.uid!, since).toArray().map((r) => JSON.parse(r.data as string)).filter((d) => !d.sem && (d.kind === 'ranked' || d.kind === 'tour' || d.comp) && new Set(d.slots.filter((s: Slot) => s.uid === a.uid || s.uid === b.uid).map((s: Slot) => s.team)).size === 2).length;
      k = Math.min(k, pr.damping(n, this.friendIds(a.uid!).includes(b.uid!)));
    }
    return k;
  }
  /** Bilan commun de deux amis en 2v2. */
  duo(x: string, y: string): pr.LadderRow & { k: string; a: string; b: string } { const [a, b] = [x, y].sort(), r = this.sql.exec('SELECT * FROM duos WHERE k=?', a + b).toArray()[0] as unknown as { rating: number; peak: number; w: number; x: number; streak: number; best: number } | undefined; return { k: a + b, a, b, ...(r ? { rating: r.rating, peak: r.peak, w: r.w, l: r.x, streak: r.streak, best: r.best } : pr.freshRow()) }; }
  putDuo(p: ReturnType<League['duo']>) { this.sql.exec('INSERT OR REPLACE INTO duos VALUES(?,?,?,?,?,?,?,?,?)', p.k, p.a, p.b, p.rating, p.peak, p.w, p.l, p.streak, p.best); }

  /** Les autres vrais joueurs connectés. 2 : l'un d'eux est libre et pourrait chercher une partie. 1 : ils sont tous en partie. 0 : personne. */
  company(uids: string[]) { let n = 0; for (const w of this.ctx.getWebSockets()) { const u = (w.deserializeAttachment() as { uid?: string } | null)?.uid; if (u && !uids.includes(u)) { if (!this.matchOf(u)) return 2; n = 1; } } return n; }
  /** Temps de recherche : trois secondes si un joueur est libre, deux et demie sinon. */
  patience(uids: string[], mode?: QMode) { const w = Number(this.env.WAIT_MS) || SEARCH; return Math.round(w * [EMPTY, ALONE, 1][this.company(uids)] * ((mode === 'tour' || mode === 'tour2') && uids.some((u) => this.friendIds(u).some((f) => !uids.includes(f) && this.joignable(f))) ? AMIS : 1)); }
  /** Un ami qu'on peut inviter tout de suite : connecté, hors partie et hors recherche. */
  joignable(uid: string) { return ['free', 'room'].includes(this.status(uid).st) && !this.queue.some((q) => q.uids.includes(uid)); }
  /** Un salon de tournoi attend la réponse des amis qu'il vient d'inviter. */
  attend(e: QEntry, now: number) { return (e.hold ?? 0) > now && (!e.inv || e.inv.some((f) => this.joignable(f))); }
  waiting(mode: QMode, now = Date.now()) { return this.queue.filter((e) => e.mode === mode && !this.attend(e, now) && e.uids.every((u) => this.online(u) && !this.matchOf(u))); }
  queueWake(now: number) { let at = Infinity; for (const e of this.queue) if (this.attend(e, now)) at = Math.min(at, e.hold!, now + 1000); if (this.queue.length) for (const mode of QMODES) { const l = this.waiting(mode, now); if (!l.length) continue; const e = l.reduce((a, x) => (x.ts < a.ts ? x : a)), end = Math.max(now + 250, e.ts + this.patience(e.uids, mode)); at = Math.min(at, l.length > 1 ? Math.min(end, now + 1000) : end); } return at; }
  /** Une seule file par mode pour tous les appareils : les vrais joueurs se retrouvent d'abord, les virtuels ne prennent que les places restantes. */
  matchmake(now: number) {
    if (!this.queue.length) return; const rating = (u: string) => this.row(u).rating;
    for (const mode of QMODES) {
      for (;;) {
        const l = this.waiting(mode, now); if (!l.length) break; for (const e of l) if (mode === 'tour2' || mode === 'lig') e.duos = this.crewsOf(e).filter((t) => t.length > 1).length;
        const old = l.reduce((a, e) => (e.ts < a.ts ? e : a)), g = next(l, now, this.patience(old.uids, mode), rating, Math.random); if (!g) break;
        this.queue = this.queue.filter((x) => !g.includes(x)); for (const u of g.flatMap((e) => e.uids)) this.send(u, { t: 'queue', on: null });
        const own = this.rooms.get(g[0].room ?? ''), e = mode === 'tour' || mode === 'tour2' || mode === 'lig' ? this.joinTour(g, now) : g.length === 1 && own ? this.startRoom(own, now) : this.launch(g, now);
        if (e) for (const u of g.flatMap((x) => x.uids)) this.send(u, { t: 'toast', msg: e });
      }
      const l = this.waiting(mode, now), all = l.reduce((a, e) => a + e.uids.length, 0); for (const e of l) {
        const o = Math.min(seatsOf([e]), all) - e.uids.length, who = mode === 'duel' || mode === 'sem' ? [] : l.filter((x) => x !== e).flatMap((x) => this.crewsOf(x)); while (who.flat().length > o) who.pop();
        if (o !== (e.o ?? 0) || who.flat().join() !== (e.l ?? []).flat().join()) { e.o = o; e.l = who; this.tellQueue(e); }
      }
    }
  }
  launch(g: QEntry[], now: number) {
    const sem = g[0].mode === 'sem' || g[0].mode === 'sem4' ? semOf(now) : null, mode = (sem ? (g[0].mode === 'sem4' ? 'ffa' : 'duel') : g[0].mode) as Mode, ev = g.find((e) => e.ev?.course)?.ev ?? g.find((e) => e.ev)?.ev, size = SEATS[mode] / 2, of = (l: string[]) => Array.from({ length: size }, (_, i) => l[i] ?? null);
    const seats = mode === 'ffa' ? shuffle(g.flatMap((e) => e.uids)) : split(g, (u) => this.row(u).rating, Math.random).flatMap(of);
    const r = this.makeRoom(seats, mode, 'ranked', { bo: ROUNDS, std: false, diff: 1, course: ev?.course ?? null, powers: true, size: 8, team: 1, ...(sem && semMode(sem.id) === mode ? { sem: sem.id } : {}), ...(ev ? { pool: 'event' as const } : {}) }); r.parties = g.map((e) => e.uids); return this.startRoom(r, now);
  }
  crewsOf(e: QEntry) { const r = this.rooms.get(e.room ?? ''), n = r?.opts.team ?? 1; return r ? Array.from({ length: Math.ceil(r.seats.length / n) }, (_, i) => r.seats.slice(i * n, (i + 1) * n).filter((s) => s).map((s) => s!.uid)).filter((t) => t.length) : [e.uids]; }
  /** Plusieurs salons cherchent le même tournoi : leurs joueurs se retrouvent dans un seul tableau. */
  joinTour(g: QEntry[], now: number) {
    const r = this.rooms.get(g[0].room ?? ''); if (!r) return 'Ce salon est fermé.';
    if (g.length > 1) {
      const n = r.opts.team, size = seatsOf(g) / n, teams = n === 2 ? crews(g.map((e) => this.crewsOf(e)), size) : g.flatMap((e) => e.uids.map((u) => [u]));
      for (const e of g.slice(1)) for (const u of e.uids) this.leaveRoom(u);
      r.opts.size = size; r.seats = Array.from({ length: size * n }, (_, i): Seat => { const u = teams[Math.floor(i / n)]?.[i % n]; return u ? { uid: u } : null; });
    }
    const e = this.startTour(r, now), t = r.tour ? this.tours.get(r.tour) : null; if (t && g.length > 1) { t.pub = true; this.pushTour(t); } return e;
  }
  /** Recherche lancée depuis un salon, quel que soit le mode. */
  search(r: Room, now: number): string | null {
    if (r.match || (r.tour && !this.tours.get(r.tour)?.done)) return 'La partie est déjà lancée.'; if (r.opts.lig && !this.ligOn(now) && (r.tour || now - r.ts > 15 * 6e4)) return this.ligWait(now); if (this.queue.some((q) => q.room === r.code)) return null;
    const mode: QMode = r.opts.sem ? this.semQueue(r.opts.sem) : r.mode !== 'tour' ? (r.mode as QMode) : r.opts.lig ? 'lig' : r.opts.team === 2 ? 'tour2' : 'tour'; this.pushRoom(r);
    this.enqueue({ mode, uids: r.seats.filter((s) => s).map((s) => s!.uid), room: r.code, ts: now, ...(r.mode === 'tour' ? { size: r.opts.size } : r.opts.pool === 'event' ? { ev: { course: r.opts.course } } : {}) }); return null;
  }
  tellQueue(e: QEntry) { for (const x of e.uids) this.send(x, { t: 'queue', on: { mode: e.mode, ts: e.ts, o: e.o ?? 0, l: (e.l ?? []).map((c) => c.map((u) => this.fiche(u))) } }); }
  enqueue(e: QEntry) { this.queue = this.queue.filter((q) => !q.uids.some((x) => e.uids.includes(x))); this.queue.push(e); this.tellQueue(e); }

  // ================================================================ tournois
  /** Ouverte, à quelques secondes près : le bouton touché juste avant la fermeture compte. */
  ligOn(now: number) { return ligOpen(now) || ligOpen(now - 8000); }
  ligWait(now: number) { return `La Ligue 2v2 rouvre dans ${Math.max(1, Math.ceil((ligTurn(now) - now) / 6e4))} min.`; }
  ligRows(t: Tour) { return ligTable(t.stages, (e) => this.entryElo(t, t.entries[e])); }
  tourView(t: Tour) { return { id: t.id, ...(t.lig ? { lig: true } : {}), ...(t.pub ? { pub: true } : {}), size: t.size, team: t.team, diff: t.diff, r: t.r, bo: t.bo, ev: t.ev ?? null, done: t.done, next: t.next, entries: t.entries.map((e) => ({ name: e.name, uids: e.uids, r: this.entryElo(t, e), l: [...e.uids.map((u) => this.fiche(u)), ...e.bots.map((b) => this.ficheBot(b))] })), stages: t.stages.map((s) => s.map((p) => { const m = p.win < 0 && p.match ? this.runs.get(p.match)?.m : null; return m && m.phase !== 'done' && m.slots.some((x) => x.uid && !x.left) ? { ...p, live: true } : p; })), go: t.go ?? [] }; }
  entryElo(t: Tour, e: Entry) { const l = [...e.uids.map((u) => this.row(u).rating), ...e.bots.map((b) => b.r ?? pr.START_ELO)]; return Math.round(l.reduce((a, x) => a + x, 0) / l.length); }
  startTour(r: Room, now: number): string | null {
    const entries: Entry[] = [], used = new Set<string>(), hum = r.seats.filter((s) => s).map((s) => s!.uid), lv = this.level(hum, r.opts);
    // Vrai tirage au sort parmi tous les joueurs virtuels, du débutant au champion : le classement des participants ne compte pas, et chacun garde son niveau et sa balle.
    const draw = shuffle([...RIVALS]), pick = (): Bot => { const q = draw.find((x) => !used.has(x.id))!; used.add(q.id); return { id: q.id, name: q.name, r: q.r, diff: diffOf(q.r), profile: q.profile }; };
    for (let i = 0; i < r.opts.size; i++) {
      const near = r.opts.lig ? pr.teamDraw(lv, 2, Math.random) : null; // en Ligue, des adversaires choisis comme en 2v2
      const uids = r.seats.slice(i * r.opts.team, (i + 1) * r.opts.team).filter((s) => s).map((s) => s!.uid), bots: Entry['bots'] = [];
      while (uids.length + bots.length < r.opts.team) bots.push(uids.length ? this.rival(pr.mateDraw(lv, Math.random), used, hum) : near ? this.rival(near.pop()!, used, hum) : pick()); // l'équipier d'un joueur est choisi comme en 2v2
      entries.push({ name: [...uids.map((u) => this.user(u).name), ...bots.map((b) => b.name)].join(' & '), uids, bots });
    }
    shuffle(entries); const field = entries.flatMap((e) => e.bots.map((b) => b.r!)), avg = field.length ? field.reduce((a, x) => a + x, 0) / field.length : lv, diff = diffOf(avg); // les récompenses suivent le niveau réel du tableau
    const t: Tour = { id: auth.token().slice(0, 12), room: r.code, size: r.opts.size, team: r.opts.team, diff, r: Math.round(avg), bo: ROUNDS, entries, stages: [], next: now, done: false, ts: now, ev: r.opts.pool === 'event' ? activeEvent(now)?.id ?? null : null, ...(r.opts.lig ? { lig: true } : {}) };
    this.tours.set(t.id, t); r.tour = t.id; r.ready = []; this.tourStage(t, now); return null;
  }
  tourStage(t: Tour, now: number) {
    const cur = t.stages[t.stages.length - 1], alive = cur ? cur.map((p) => (p.win === 0 ? p.a : p.b)) : t.entries.map((_, i) => i); t.next = 0;
    if (!cur || cur.every((p) => p.win >= 0)) { t.go = []; t.at = now; const s: Pair[] = []; if (t.lig) for (const [a, b] of LIG_PLAN[t.stages.length]) s.push({ a, b, win: -1, match: null, score: '' }); else for (let i = 0; i < alive.length; i += 2) s.push({ a: alive[i], b: alive[i + 1], win: -1, match: null, score: '' }); t.stages.push(s); }
    this.tourMatches(t, now);
  }
  /** Parcours d'un tour du tableau : tirés une fois, joués par tout le monde, et jamais déjà vus dans ce tournoi. */
  tourMaps(t: Tour, st: number, now: number): string[] {
    t.maps ??= []; if (t.maps[st]) return t.maps[st];
    const ev = t.ev ? EVENTS.get(t.ev) : null, pool = ev ? { id: ev.id, courses: ev.courses.map((c) => c.id), mix: ev.mix, only: true } : poolAt(now, false), seen = new Set(t.maps.flat().filter(Boolean).map(baseId)); let l: string[] = [];
    for (let k = 0; k < 30; k++) { l = pickCourses(ROUNDS, null, Math.random, pool); if (!l.some((x) => seen.has(baseId(x)))) break; }
    return (t.maps[st] = l);
  }
  /** Encore en course dans ce tournoi : pas battu, même s'il attend le tour suivant. */
  inTour(uid: string, t: Tour | null | undefined) { return !!t && !t.done && !!t.lig || !!t && !t.done && !t.stages.some((s) => s.some((p) => p.win >= 0 && t.entries[p.win === 0 ? p.b : p.a].uids.includes(uid))); }
  /** dernière vérification des matchs en attente d'un joueur parti */ nudged = 0;
  tourMatches(t: Tour, now: number, quiet = false) {
    const st = t.stages.length - 1, maps = this.tourMaps(t, st, now), room = this.rooms.get(t.room), o: Opts = { bo: ROUNDS, std: room?.opts.std ?? true, diff: t.diff, course: null, powers: room?.opts.powers ?? true, size: t.size, team: t.team };
    t.stages[st].forEach((p, i) => {
      if (p.win >= 0 || (p.match && this.runs.has(p.match)) || this.bg.has(t.id + i)) return;
      const es = [t.entries[p.a], t.entries[p.b]], all = es.flatMap((e) => e.uids), here = all.filter((u) => room?.seats.some((s) => s?.uid === u)), hum = here.length ? all : [];
      // Rien ne démarre sans les joueurs : le match attend que chacun de ceux qui sont là l'ait lancé. Déconnectés depuis une minute, ils ne bloquent plus leurs amis.
      if (here.length) { const on = here.filter((u) => this.online(u)), gone = !on.length && here.every((u) => now - (this.offAt.get(u) ?? 0) > 60e3) && !!room?.seats.some((s) => s && this.online(s.uid)); const idle = now - (t.at ?? now), late = !!t.pub && on.length > 0 && (idle > 120e3 || (idle > 40e3 && on.some((u) => t.go?.includes(u)))); if (!gone && !late && (!on.length || on.some((u) => !t.go?.includes(u)))) return; }
      const slots = this.varied(es.flatMap((e, team) => [...e.uids.map((u) => this.slot(u, team, o, null)), ...e.bots.map((b) => this.slot(null, team, o, b))]), o.std);
      const m = newMatch({ id: auth.token().slice(0, 12), room: t.room, mode: t.team === 2 ? 'duo' : 'duel', kind: 'tour', std: o.std, bo: ROUNDS, mort: room?.opts.mort !== false, slots: slots.map((s) => (s.uid && !here.includes(s.uid) ? { ...s, left: true, relay: true } : s)), courses: [...maps], tour: t.id, leg: st, of: t.size, ...(t.lig ? { lig: true } : {}) }); p.match = m.id;
      this.deal(m); if (hum.length) { const r = this.runner(m); this.runs.set(m.id, r); m.first = this.opener(m); r.startRound(now, 0); } else this.play({ tour: t.id, stage: st, i, m, clock: { now: 0 } });
    });
    if (!quiet) this.pushTour(t);
  }
  /** Joue en arrière-plan un match de tournoi entre bots, depuis le début ou depuis un état repris. */
  play(j: { tour: string; stage: number; i: number; m: Match; clock: Clock }) { this.bg.set(j.tour + j.i, { ...j, g: playOut(j.m, Math.random, j.clock) }); }
  pushTour(t: Tour) { this.put('tour', t.id, t); const r = this.rooms.get(t.room); if (r) this.pushRoom(r); }
  tourResult(id: string, st: number, i: number, m: Match, now: number) {
    const t = this.tours.get(id); if (!t || !t.stages[st]) return; const p = t.stages[st][i]; p.win = m.winner; p.score = (m.bo > 1 ? m.wins : m.wins.map((_, k) => m.results.reduce((a, r) => a + r.teams[k], 0))).join(' – ');
    if (t.lig) { p.tb = !!m.tie; if (t.stages[st].every((q) => q.win >= 0)) this.ligNext(t, now); this.pushTour(t); this.tourEnd(t); return; }
    const lost = t.entries[p.win === 0 ? p.b : p.a], left = t.size / 2 ** (st + 1); this.tourPrize(t, lost, left + 1, now); // place = nombre d'équipes restantes + 1
    if (t.stages[st].every((q) => q.win >= 0)) { if (t.stages[st].length === 1) { t.done = true; this.tourPrize(t, t.entries[p.win === 0 ? p.a : p.b], 1, now); this.sql.exec('INSERT OR REPLACE INTO tours VALUES(?,?,?)', t.id, now, JSON.stringify(this.tourView(t))); } else t.next = now + 600; }
    this.pushTour(t); this.tourEnd(t);
  }
  tourEnd(t: Tour) { if (t.done) { this.drop('tour', t.id); if (!this.rooms.has(t.room)) this.tours.delete(t.id); } }
  /** Fin d'une journée de Ligue : la suivante, ou les prix. */
  ligNext(t: Tour, now: number) {
    if (t.stages.length < LIG_PLAN.length) { t.next = now + 600; return; }
    t.done = true; this.ligRows(t).forEach((r, i) => {
      for (const uid of t.entries[r.e].uids) {
        if (!this.rooms.get(t.room)?.seats.some((s) => s?.uid === uid)) continue; // parti avant la fin : pas de récompense
        const u = this.user(uid), g = pr.noGains(), z = LIG_PRIZE[i]; pr.grant(u.p, g, { xp: z.xp, coins: z.coins, gems: z.gems, chest: z.chest });
        pr.track(u.p, now, { tour: 1 }); pr.checkAch(u.p, g, now); this.save(u); this.sql.exec('INSERT OR REPLACE INTO tp VALUES(?,?,?,?)', uid, t.id, now, i + 1); this.send(uid, { t: 'prize', place: i + 1, gains: g, ev: null, lig: true }); this.send(uid, this.me(uid));
      }
    });
    this.sql.exec('INSERT OR REPLACE INTO tours VALUES(?,?,?)', t.id, now, JSON.stringify(this.tourView(t)));
  }
  tourPrize(t: Tour, e: Entry, place: number, now: number) {
    for (const uid of e.uids) {
      if (!this.rooms.get(t.room)?.seats.some((s) => s?.uid === uid)) continue; // parti avant la fin : pas de récompense
      const u = this.user(uid), g = pr.noGains(), top = pr.TOUR_PRIZE[pr.tourTier(t.size, t.r ?? pr.START_ELO)], rank = place === 1 ? 3 : place === 2 ? 2 : place <= 4 ? 1 : 0, k = 0.5 + 0.25 * t.diff;
      u.p.tot.tours++; if (rank === 3) u.p.tot.tourWins++;
      pr.grant(u.p, g, { xp: Math.round([20, 45, 80, 140][rank] * k), coins: rank === 3 ? top.coins : Math.round([20, 60, 120][rank] * k), gems: rank === 3 ? top.gems : 0, chest: rank === 3 ? top.chest : rank === 2 ? 2 : undefined });
      if (rank === 3 && t.size === 8 && t.team === 1 && semOf(now).id === 'coupe') semAdvance(u.p, g, now, 5, false, 0);
      if (rank === 3) g.ball = pr.prizeBall(u.p, top.w, Math.random);
      const e = t.ev ? EVENTS.get(t.ev) : null; if (e) { const q = tourPoints(place, t.diff); advance(e, u.p, g, q, { evtour: rank === 3 ? 1 : 0 }); this.addEv(e, uid, q, rank === 3, 0, now); g.ev = q; }
      pr.track(u.p, now, { tour: 1 }); pr.checkAch(u.p, g, now); this.save(u);
      this.sql.exec('INSERT OR REPLACE INTO tp VALUES(?,?,?,?)', uid, t.id, now, place); this.send(uid, { t: 'prize', place, gains: g, ev: t.ev ?? null }); this.send(uid, this.me(uid));
    }
  }

  // ================================================================ défi quotidien
  /** Les nouveaux parcours entrent dans le défi le 30 décembre 2026 : jamais de changement en cours de journée. */
  /** File de l'événement de la semaine : à part, puisque la règle change. La Coupe royale partage celle des tournois. */
  semQueue(id: SemId): QMode { return id === 'survie' ? 'sem4' : id === 'coupe' ? 'tour' : 'sem'; }
  /** Le défi du jour ne change pas le jour où la liste s'allonge : on tire encore, ce jour-là, dans celle d'avant les Dunes d'Arabie. */
  dailyCourse(now: number) { const d = pr.dayOf(now), [l, k] = d < 20817 ? [CLASSICS, 7] : [d < 20818 ? EVERY : d < 20820 ? ALL.filter((c) => !TERRAINS10.some((x) => x.id === c.id)) : ALL, 11]; return l[(d * k) % l.length].id + (Math.floor(d / 10) % 2 ? '~m' : ''); }
  dailyDone(u: User, o: { t: number | null; shots: number; pen: number } | undefined, g: pr.Gains, now: number) {
    if (o?.t == null) return; const day = pr.dayOf(now), score = Math.round((o.t + 2 * o.shots + 3 * o.pen) * 100) / 100, r = this.sql.exec('SELECT score FROM daily WHERE day=? AND uid=?', day, u.id).toArray()[0];
    if (!r || r.score === null) { pr.grant(u.p, g, { coins: 80, xp: 50 }); u.p.tot.dailies++; pr.track(u.p, now, { daily: 1 }); }
    if (!r || r.score === null || score < (r.score as number)) this.sql.exec('INSERT INTO daily VALUES(?,?,1,?,?,?,?) ON CONFLICT(day,uid) DO UPDATE SET score=excluded.score,time=excluded.time,shots=excluded.shots,pen=excluded.pen', day, u.id, score, o.t, o.shots, o.pen);
  }

  // ================================================================ commandes
  ops: Record<string, (this: League, uid: string, m: Msg, now: number) => Msg | string | null | void> = {
    // --- partie
    shoot(uid, m, now) { const r = this.matchOf(uid); if (!r) return 'Aucun match en cours.'; const i = r.m.slots.findIndex((s) => s.uid === uid); r.advance(now); const e = r.shoot(i, Number(m.dx), Number(m.dy), Number(m.tick), Array.isArray(m.pw) ? m.pw.slice(0, 2).map(Number) : [], now, Array.isArray(m.at) ? [Number(m.at[0]), Number(m.at[1])] : undefined, Number(m.sd) < 0 ? -1 : 1); if (e) this.send(uid, { t: 'ball', s: i, b: r.m.balls[i], mid: r.m.id, now }); return e; },
    place(uid, m, now) { const r = this.matchOf(uid); if (!r) return 'Aucun match en cours.'; r.advance(now); return r.place(r.m.slots.findIndex((s) => s.uid === uid), Number(m.x), Number(m.y), now); },
    power(uid, m, now) { const r = this.matchOf(uid); if (!r) return 'Aucun match en cours.'; return r.power(r.m.slots.findIndex((s) => s.uid === uid), clampInt(m.slot, 0, 1, 0), Number(m.tick), now, Number(m.sd) < 0 ? -1 : 1, Array.isArray(m.to) && m.to.length === 2 ? [Number(m.to[0]), Number(m.to[1])] : undefined); },
    go(uid, _m, now) { this.matchOf(uid)?.go(uid, now); },
    /** Visée en direct, relayée telle quelle aux autres joueurs du match (sur Supabase, les clients se l'envoient par le canal du match). */
    aim(uid, m) { const r = this.matchOf(uid), d = m.d; if (!r || !(d === null || (Array.isArray(d) && d.length === 3 && d.every(Number.isFinite)))) return; const s = r.m.slots.findIndex((q) => q.uid === uid); for (const q of [...r.m.slots.map((x) => x.uid), ...this.eyes(r.m.id)]) if (q && q !== uid) this.send(q, { t: 'live', s, d }); },
    say(uid, m, now) { const i = clampInt(m.i, 0, QUICK.length - 1, 0), r = this.matchOf(uid), room = this.roomOf(uid), to = r ? [...r.m.slots.map((s) => (s.left ? null : s.uid)), ...this.eyes(r.m.id)] : room ? room.seats.map((s) => s?.uid) : []; if (r) { if (this.chatty(r.m, uid, now)) return 'Doucement ! Attends quelques secondes.'; this.tell(r.m, uid, QUICK[i], now); } for (const o of to) if (o) this.send(o, { t: 'say', uid, i }); },
    /** Message libre dans la conversation de la partie, joueur ou spectateur. */
    talk(uid, m, now) {
      const r = this.matchOf(uid) ?? this.runs.get(this.watch.get(uid)?.mid ?? ''); if (!r) return 'La partie est terminée.'; const txt = clean(m.txt, TALK_LEN); if (!txt) return 'Écris d’abord un message.';
      if (this.chatty(r.m, uid, now)) return 'Doucement ! Attends quelques secondes.'; this.tell(r.m, uid, txt, now); this.count(this.user(uid), 'talk'); this.save(this.user(uid)); return { sent: this.talks.get(r.m.id)!.at(-1)!.id };
    },
    /** Observer un joueur en pleine partie. */
    watch(uid, m, now) {
      const f = String(m.uid); const own = this.roomOf(uid); if (!this.sql.exec('SELECT id FROM users WHERE id=?', f).toArray().length) return 'Joueur introuvable.'; if (f === uid || (!this.peut(uid, f, 'w') && !(own?.tour && own.seats.some((s) => s?.uid === f)))) return 'Ce joueur réserve ses parties à ses amis.'; if (this.matchOf(uid)) return 'Tu es déjà en match.';
      const r = this.matchOf(f); if (!r) return 'Sa partie n’est pas en cours.'; r.advance(now); if (r.m.phase === 'done') return 'Sa partie vient de se terminer.';
      this.unwatch(uid); this.count(this.user(uid), 'watch'); this.save(this.user(uid)); this.watch.set(uid, { f, mid: r.m.id }); this.send(uid, { t: 'match', m: this.view(r.m), mid: r.m.id, now }); this.tellEyes(r.m.id);
    },
    unwatch(uid) { this.unwatch(uid); },
    quit(uid, _m, now) {
      const r = this.matchOf(uid); if (!r) return; const team = r.m.slots.find((s) => s.uid === uid)!.team; r.leave(uid);
      // Plus aucun humain : inutile de jouer la suite, l'équipe adverse l'emporte.
      if (r.m.slots.every((s) => !s.uid || s.left)) { if (r.m.winner < 0) { r.m.winner = r.m.slots.find((s) => s.team !== team && !r.m.gone?.includes(s.team))?.team ?? 0; if (r.m.gone?.length) r.m.place = ranks(r.m, r.m.winner); } r.m.phase = 'done'; this.kick(now); }
    },
    /** En tournoi, chacun lance son match quand il est prêt. */
    tourgo(uid, _m, now) { const r = this.roomOf(uid), t = r?.tour ? this.tours.get(r.tour) : null; if (!t || t.done) return 'C’est déjà terminé.'; if (this.matchOf(uid)) return 'Ton match est en cours.'; t.go ??= []; if (!t.go.includes(uid)) t.go.push(uid); this.tourMatches(t, now); },
    // --- messagerie privée, entre amis seulement
    dm(uid, m, now) {
      const f = String(m.uid), txt = clean(m.txt, DM_LEN); if (!txt) return 'Écris d’abord un message.'; if (!this.friendIds(uid).includes(f)) return 'Tu ne peux écrire qu’à tes amis.';
      if ((this.sql.exec('SELECT COUNT(*) AS n FROM dm WHERE a=? AND ts>?', uid, now - 10e3).one().n as number) >= 8) return 'Doucement ! Attends quelques secondes.';
      const k = [uid, f].sort().join('|'), id = (this.sql.exec('SELECT COALESCE(MAX(id),0) AS n FROM dm').one().n as number) + 1; this.sql.exec('INSERT INTO dm(id,k,a,b,ts,txt) VALUES(?,?,?,?,?,?)', id, k, uid, f, now, txt); this.sql.exec('INSERT OR REPLACE INTO dmr VALUES(?,?,?)', uid, f, id);
      this.sql.exec('DELETE FROM dm WHERE k=? AND id<=COALESCE((SELECT id FROM dm WHERE k=? ORDER BY id DESC LIMIT 1 OFFSET ?),0)', k, k, DM_KEEP);
      this.count(this.user(uid), 'talk'); this.save(this.user(uid)); const d = { id, a: uid, ts: now, txt }; this.send(uid, { t: 'dm', with: f, d }); this.send(f, { t: 'dm', with: uid, d, who: this.mini(uid), n: this.unread(f, uid) }); this.ring(f, { k: 'm', from: uid, id, txt }, now); return { sent: id };
    },
    dms(uid, m) {
      const f = String(m.uid); if (!this.friendIds(uid).includes(f)) return 'Tu ne peux écrire qu’à tes amis.'; const k = [uid, f].sort().join('|'), to = clampInt(m.before, 1, 1e15, 1e15), l = this.sql.exec('SELECT id,a,ts,txt FROM dm WHERE k=? AND id<? ORDER BY id DESC LIMIT 41', k, to).toArray();
      if (!m.before && l[0]) this.read(uid, f, l[0].id as number); return { l: l.slice(0, 40).reverse(), more: l.length > 40 };
    },
    dmread(uid, m) { this.read(uid, String(m.uid), clampInt(m.id, 0, 1e15, 0)); },
    /** Note de mise à jour lue : elle ne s'affiche qu'une fois par joueur, quel que soit son appareil. */
    semvu(uid, _m, now) { const u = this.user(uid), w = pr.weekOf(now); if (u.p.semvu === w) return; u.p.semvu = w; this.save(u); },
    news(uid, m) { const v = String(m.v); if (!/^\d{1,3}\.\d{1,3}$/.test(v)) return; const u = this.user(uid); if (u.p.news === v) return; u.p.news = v; this.save(u); },
    /** Titres révélés : ils ne seront plus annoncés. */
    vu(uid) { const u = this.user(uid); if (!u.p.fresh.length) return; u.p.fresh = []; this.save(u); },
    /** Abonnement de cet appareil aux notifications. `w` vide : il n'en veut plus. */
    /** Essai demandé depuis les réglages : une vraie notification, vers ce seul appareil, le temps de fermer le jeu. */
    pushtest(uid, m, now) {
      const s = this.sql.exec('SELECT ep,k,a FROM push WHERE ep=? AND uid=?', String(m.ep ?? ''), uid).toArray()[0]; if (!s || !this.env.VAPID_PUB) return 'Cet appareil n’est pas encore inscrit. Active un type de notification.';
      if (now - (this.rung.get('t|' + uid) ?? 0) < 2e4) return 'Un essai est déjà en route.'; this.rung.set('t|' + uid, now);
      this.outbox.push({ sub: s as never, wait: 8000, ttl: 600, topic: 'essai', body: { id: 'essai:' + now, t: 'Ça marche !', b: 'Les notifications arrivent bien sur ce téléphone.', tag: 'essai', go: '', test: 1, exp: now + 6e5 } }); return {};
    },
    push(uid, m, now) {
      const ep = String(m.ep ?? ''), w = ['m', 'i', 'f'].filter((k) => String(m.w ?? '').includes(k)).join(''); if (!w) { this.sql.exec('DELETE FROM push WHERE ep=? AND uid=?', ep, uid); this.tellFriends(uid); return {}; }
      if (!this.env.VAPID_PUB || !pushHost(ep, !!this.env.PUSH_ANY) || !/^[\w-]{87}$/.test(String(m.k)) || !/^[\w-]{22}$/.test(String(m.a))) return 'Cet appareil ne peut pas recevoir de notifications.';
      const o = this.sql.exec('SELECT * FROM push WHERE ep=?', ep).toArray()[0]; if (o && o.uid === uid && o.k === m.k && o.a === m.a && o.w === w && now - (o.ts as number) < 864e5) return {};
      this.sql.exec('INSERT OR REPLACE INTO push VALUES(?,?,?,?,?,?)', ep, uid, m.k, m.a, w, now); this.sql.exec('DELETE FROM push WHERE uid=? AND ep NOT IN (SELECT ep FROM push WHERE uid=? ORDER BY ts DESC LIMIT 6)', uid, uid); if (o?.w !== w || o?.uid !== uid) this.tellFriends(uid); return {};
    },
    // --- salons
    quick(uid, m, now) { if (this.matchOf(uid)) return 'Tu es déjà en match.'; const mode = (['duel', 'duo', 'trio', 'ffa', 'solo'] as const).find((x) => x === m.mode); if (!mode) return 'Mode inconnu.'; const train = !!m.training || mode === 'solo', r = this.makeRoom([uid], mode, train ? 'training' : 'friendly', this.options({ ...m, comp: !train }, mode, undefined, train)); return train ? this.startRoom(r, now) : this.search(r, now); },
    /** Événement de la semaine : seul face au premier vrai joueur trouvé. */
    sem(uid, _m, now) {
      if (this.matchOf(uid)) return 'Tu es déjà en match.'; const e = semOf(now), mode = semMode(e.id); if (mode === 'tour') return 'La Coupe royale se lance comme un tournoi.';
      const r = this.makeRoom([uid], mode, 'friendly', { ...this.options({ comp: true }, mode), sem: e.id }); return this.search(r, now);
    },
    create(uid, m, now) { if (this.matchOf(uid)) return 'Tu es déjà en match.'; if (m.lig === true && !this.ligOn(now)) return this.ligWait(now); const mode = (['duel', 'duo', 'trio', 'ffa', 'tour'] as const).find((x) => x === m.mode) ?? 'duo', r = this.makeRoom([uid], mode, 'friendly', this.options({ ...m, comp: !!TEAM[mode] && !!m.team2 }, mode)); this.pushRoom(r); return { code: r.code }; },
    join(uid, m, now) {
      if (m.inv && !this.sql.exec('SELECT f FROM inv WHERE t=?', uid).toArray().some((r) => this.invOf(uid, r.f as string, now)?.code === m.code) && !this.rooms.get(String(m.code))?.seats.some((s) => s?.uid === uid)) return 'Cette invitation n’est plus valable.';
      const r = this.rooms.get(String(m.code ?? '').trim().toUpperCase()); if (!r || r.kind === 'daily' || r.kind === 'training') return 'Aucun salon avec ce code.'; if (r.seats.some((s) => s?.uid === uid)) { this.pushRoom(r); return null; }
      if (this.matchOf(uid)) return 'Tu es déjà en match.'; const i = r.seats.findIndex((s) => !s); if (i < 0 || !this.free(r)) return 'Ce salon est complet.'; this.leaveRoom(uid); r.seats[i] = { uid }; const q = this.queue.find((e) => e.room === r.code); if (q) { q.uids.push(uid); q.inv = q.inv?.filter((x) => x !== uid); if (q.hold && !q.inv?.length) { q.hold = now + 1200; delete q.inv; } } this.sql.exec('DELETE FROM inv WHERE t=? AND code=?', uid, r.code); if (r.opts.comp) r.ready.push(uid); // en équipe, rejoindre suffit : l'hôte peut lancer tout de suite
      this.pushRoom(r); if (q) this.tellQueue(q); return { code: r.code };
    },
    leave(uid) { this.leaveRoom(uid); this.send(uid, { t: 'room', room: null }); },
    opts(uid, m) {
      const r = this.roomOf(uid); if (!r || r.host !== uid || r.match || r.kind !== 'friendly' || r.opts.comp || (r.tour && !this.tours.get(r.tour)?.done)) return 'Seul l’hôte peut régler le salon.'; if (this.queue.some((q) => q.room === r.code)) return 'La recherche est en cours.'; const mode = (['duel', 'duo', 'trio', 'ffa', 'tour'] as const).find((x) => x === m.mode) ?? r.mode, o = this.options({ ...m, lig: undefined }, mode, r.opts), n = this.seatCount(mode, o), hum = r.seats.filter((s) => s);
      if (hum.length > n) return 'Trop de joueurs pour ce mode.'; if (mode !== r.mode || n !== r.seats.length) r.seats = Array.from({ length: n }, (_, i) => hum[i] ?? null); r.mode = mode; r.opts = o; r.ready = []; r.tour = null; this.pushRoom(r);
    },
    seat(uid, m) { const r = this.roomOf(uid), i = clampInt(m.i, 0, 31, 0); if (!r || r.match || r.opts.comp || i >= r.seats.length || r.seats[i]) return 'Place occupée.'; r.seats[r.seats.findIndex((s) => s?.uid === uid)] = null; r.seats[i] = { uid }; r.ready = r.ready.filter((x) => x !== uid); this.pushRoom(r); },
    ready(uid, m) { const r = this.roomOf(uid); if (!r) return 'Salon fermé.'; r.ready = r.ready.filter((x) => x !== uid); if (m.on) r.ready.push(uid); this.pushRoom(r); },
    start(uid, _m, now) { const r = this.roomOf(uid); if (!r || r.host !== uid) return 'Seul l’hôte peut lancer.'; if (r.seats.some((s) => s && s.uid !== uid && this.online(s.uid) && !r.ready.includes(s.uid))) return 'Tout le monde n’est pas prêt.'; for (const s of r.seats) if (s && s.uid !== uid && !this.online(s.uid)) this.leaveRoom(s.uid); if (r.mode === 'tour' || (TEAM[r.mode] && r.opts.comp)) return this.search(r, now); return this.startRoom(r, now); },
    kickout(uid, m) { const r = this.roomOf(uid); if (!r || r.host !== uid || r.match || m.uid === uid) return 'Impossible.'; if (r.seats.some((s) => s?.uid === m.uid)) { this.leaveRoom(m.uid as string); this.send(m.uid as string, { t: 'room', room: null }); } },
    invite(uid, m, now) { const r = this.roomOf(uid), f = String(m.uid); if (!r) return 'Crée d’abord un salon.'; if (f === uid || !this.sql.exec('SELECT id FROM users WHERE id=?', f).toArray().length) return 'Joueur introuvable.'; if (!this.peut(uid, f, 'i')) return 'Ce joueur n’accepte que les invitations de ses amis.';
      // Hors amis : seulement un joueur connecté et disponible, une fois toutes les trente secondes, sans notification sur son téléphone.
      if (!this.ami(uid, f)) { if (!this.joignable(f)) return 'Ce joueur n’est plus disponible.'; const v = this.sql.exec('SELECT ts FROM inv WHERE t=? AND f=?', f, uid).toArray()[0]; if (v && now - (v.ts as number) < 3e4) return 'Invitation déjà envoyée : laisse-lui le temps de répondre.'; if ((this.sql.exec('SELECT COUNT(*) AS n FROM inv WHERE f=? AND ts>?', uid, now - 6e4).one().n as number) >= 6) return 'Doucement ! Attends un peu avant d’inviter quelqu’un d’autre.'; }
      // Pendant la recherche d'un tournoi : amis connectés et disponibles seulement, et la recherche leur laisse le temps de répondre.
      const q = this.queue.find((e) => e.room === r.code); if (q && r.mode === 'tour' && !r.opts.lig) { if (!this.joignable(f)) return 'Ton ami n’est plus disponible.'; if (!this.free(r)) return 'Ton tournoi est complet.'; q.inv = [...new Set([...(q.inv ?? []), f])]; q.hold = Math.min(now + HOLD, q.ts + HOLD_MAX); q.o = 0; q.l = []; this.tellQueue(q); }
      if (!this.online(f) && !this.rings(f, 'i')) return 'Ton ami n’est pas connecté : envoie-lui le code ' + r.code + '.'; this.call(uid, f, r, now); return this.here(f, now) ? {} : { far: true }; },
    /** Revanche : recrée le même type de partie que la dernière jouée ensemble et invite l'ami. */
    rematch(uid, m, now) {
      const f = String(m.uid), last = this.lastWith(uid, f); if (!this.friendIds(uid).includes(f) || !last) return 'Vous n’avez pas encore joué ensemble.'; const s = this.status(f); if (s.st === 'off' && !this.rings(f, 'i')) return 'Ton ami est hors ligne.'; if (s.st === 'play') return 'Ton ami est en pleine partie.'; if (this.matchOf(uid)) return 'Tu es déjà en match.';
      const mode = last.mode === 'solo' ? 'duel' : last.mode, r = this.makeRoom([uid], mode, 'friendly', this.options({ std: last.std, comp: last.team && !!TEAM[mode] }, mode)); this.pushRoom(r); this.call(uid, f, r, now, true); return { code: r.code };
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
      const u = this.user(uid), p = u.p, v = String(m.v); if (m.k === 'ball' && p.balls[v] && BALL.get(v)?.skin) p.skin = v; else if (m.k === 'ball' && p.balls[v]) { p.ball = v; p.skin = ''; } else if (m.k === 'avatar' && p.avatars.includes(v)) p.avatar = v; else if (m.k === 'title' && p.titles.includes(v)) { if (p.title !== v) p.odd.title = (p.odd.title ?? 0) + 1; p.title = v; p.fresh = p.fresh.filter((t) => t !== v); }
      else if (m.k === 'power') { const i = clampInt(m.i, 0, 1, 0), id = v as PowerId; if (!Object.hasOwn(POWERS, id)) return 'Atout inconnu.'; if (!p.cards.includes(id)) return 'Cette carte se trouve dans les coffres.'; if (precious(id) && precious(p.powers[1 - i]) && p.powers[1 - i] !== id) return 'Une seule carte Légendaire ou plus rare à la fois.'; if (p.powers[1 - i] === id) p.powers[1 - i] = p.powers[i]; p.powers[i] = id; } else return 'Indisponible.';
      this.save(u); this.send(uid, this.me(uid)); const r = this.roomOf(uid); if (r) this.pushRoom(r);
    },
    stat(uid, m) { const u = this.user(uid), e = pr.upgradeStat(u.p, m.s as Stat); if (e) return e; const g = pr.noGains(); pr.checkAch(u.p, g, Date.now()); this.save(u); this.send(uid, this.me(uid)); return { s: STATS.indexOf(m.s as Stat) }; },
    ballup(uid, m) { const u = this.user(uid), e = pr.upgradeBall(u.p, String(m.b)); if (e) return e; this.save(u); this.send(uid, this.me(uid)); },
    /** Le joueur a vu le bilan de sa saison. */
    saisonvue(uid) { const u = this.user(uid); for (const s of u.p.seasons) delete s.g; this.save(u); return { ok: true }; },
    /** Ouvre le plus ancien cadeau reçu : la balle n'est donnée qu'à cet instant, une seule fois. */
    gift(uid, _m, now) { const u = this.user(uid), r = this.sql.exec('SELECT id,ball,who FROM gifts WHERE uid=? ORDER BY id LIMIT 1', uid).toArray()[0]; if (!r) return 'Ce cadeau est déjà ouvert.'; this.sql.exec('DELETE FROM gifts WHERE id=?', r.id); if (BALL.get(r.ball as string)?.solo && !this.owns(uid, r.ball as string)) return 'Ce cadeau n’est pas pour toi.'; const ball = pr.giveBall(u.p, r.ball as string); pr.checkAch(u.p, pr.noGains(), now); this.save(u); this.send(uid, this.me(uid)); return ball ? { ball, who: r.who } : 'Ce cadeau est vide.'; },
    /** Cadeau de fête : la date et la remise unique sont vérifiées ici, à l'heure du serveur. */
    fete(uid, _m, now) { const u = this.user(uid), no = takeFete(u.p, now); if (no) return no; pr.checkAch(u.p, pr.noGains(), now); this.save(u); this.send(uid, this.me(uid)); return { ok: 1 }; },
    chest(uid, m, now) { const u = this.user(uid), loot = pr.openChest(u.p, clampInt(m.i, 0, 99, 0), Math.random); if (!loot) return 'Coffre introuvable.'; if (loot.title) u.p.fresh = u.p.fresh.filter((t) => t !== loot.title!.t); const g = pr.noGains(); pr.checkAch(u.p, g, now); this.save(u); this.send(uid, this.me(uid)); return { loot, ach: g.ach }; },
    /** Diamants contre pièces : le client désigne une offre, le serveur décide de tout le reste. */
    swap(uid, m) { const o = SWAPS.find((x) => x.gems === m.g), u = this.user(uid); if (!o) return 'Article inconnu.'; if (u.p.gems < o.gems) return `Il te manque ${o.gems - u.p.gems} diamants.`; u.p.gems -= o.gems; u.p.coins += o.coins; this.trade(auth.token().slice(0, 24), uid, 'swap', -o.gems, o.coins); this.save(u); this.send(uid, this.me(uid)); return { coins: o.coins, gems: o.gems }; },
    thanks(uid, m) { this.sql.exec("UPDATE trades SET seen=1 WHERE id=? AND uid=? AND k='buy'", String(m.of), uid); },
    /** Tutoriel demandé pour ce joueur : vu, il ne se relance plus. */
    learnt(uid) { const u = this.user(uid); if (u.p.odd.tuto) { delete u.p.odd.tuto; this.save(u); } },
    trades(uid) { return { list: this.sql.exec('SELECT k,gems,coins,cents,ts FROM trades WHERE uid=? ORDER BY ts DESC LIMIT 60', uid).toArray() }; },
    buy(uid, m) { const u = this.user(uid), e = pr.buy(u.p, String(m.k), String(m.v)); if (e) return e; this.save(u); this.send(uid, this.me(uid)); },
    login(uid, _m, now) { const u = this.user(uid), g = pr.claimLogin(u.p, now); if (!g) return 'Déjà récupéré aujourd’hui.'; this.save(u); this.send(uid, this.me(uid)); return { gains: g, streak: u.p.login.streak }; },
    missions(uid, _m, now) { const u = this.user(uid), g = pr.claimMissions(u.p, now); if (!g) return 'Aucune récompense à prendre.'; pr.checkAch(u.p, g, now); this.save(u); this.send(uid, this.me(uid)); return { gains: g }; },
    mission(uid, m, now) { const u = this.user(uid), g = pr.claimMission(u.p, String(m.m), now); if (!g) return 'Mission non terminée.'; pr.checkAch(u.p, g, now); this.save(u); this.send(uid, this.me(uid)); return { gains: g }; },
    /** Photo d'un joueur, demandée une fois par version et gardée par le téléphone. */
    photo(_uid, m) { const r = this.sql.exec('SELECT v,data FROM photos WHERE uid=?', String(m.uid)).toArray()[0]; return { v: r?.v ?? 0, data: r?.data ?? null }; },
    // --- social
    addFriend(uid, m, now) {
      const q = String(m.code ?? '').trim(), f = (m.uid ? this.sql.exec('SELECT id FROM users WHERE id=?', String(m.uid)) : this.sql.exec('SELECT id FROM users WHERE code=? OR lname=?', q.toUpperCase(), q.toLowerCase())).toArray()[0]?.id as string | undefined; if (!f) return 'Aucun joueur avec cet identifiant.'; if (f === uid) return 'C’est ton propre identifiant !'; if (this.mur(uid, f)) return this.sql.exec('SELECT a FROM blocks WHERE a=? AND b=?', uid, f).toArray().length ? 'Tu as bloqué ce joueur.' : 'Ce joueur n’accepte pas de demande.';
      const ex = this.sql.exec('SELECT a,ok FROM friends WHERE (a=? AND b=?) OR (a=? AND b=?)', uid, f, f, uid).toArray()[0]; if (ex?.ok) return 'Vous êtes déjà amis.'; if (ex?.a === uid) return 'Demande déjà envoyée.';
      if (ex) this.sql.exec('UPDATE friends SET ok=1 WHERE a=? AND b=?', f, uid); else this.sql.exec('INSERT INTO friends VALUES(?,?,0,?)', uid, f, now); this.send(uid, this.friends(uid)); this.send(f, this.friends(f)); this.send(f, { t: 'toast', msg: ex ? this.user(uid).name + ' est maintenant ton ami.' : this.user(uid).name + ' veut t’ajouter en ami.' }); if (!ex) this.ring(f, { k: 'f', from: uid }, now); return { name: this.user(f).name, done: !!ex };
    },
    answer(uid, m) { const f = String(m.uid); if (m.ok) this.sql.exec('UPDATE friends SET ok=1 WHERE a=? AND b=?', f, uid); else this.sql.exec('DELETE FROM friends WHERE a=? AND b=? AND ok=0', f, uid); this.send(uid, this.friends(uid)); this.send(f, this.friends(f)); if (m.ok) this.send(f, { t: 'toast', msg: this.user(uid).name + ' a accepté ta demande.' }); },
    /** Vrais joueurs présents en ce moment, amis ou non : jamais d'adversaire virtuel, ni de joueur bloqué. */
    joueurs(uid, _m, now) {
      const ids = [...new Set(this.ctx.getWebSockets().filter((w) => w.readyState === 1 && now - (this.seen.get(w) ?? now) < this.silence).map((w) => (w.deserializeAttachment() as { uid: string } | null)?.uid).filter((x): x is string => !!x))].filter((f) => f === uid || !this.mur(uid, f)).slice(0, 100), fr = new Set(this.friendIds(uid)), ord = ['free', 'room', 'play', 'off'];
      const list = (this.board(`uid IN (${ids.map(() => '?').join()})`, ...ids) as (Msg & { uid: string })[]).map((x) => { const f = x.uid as string, ami = fr.has(f), { st, live, tr, code } = this.status(f); return { ...x, st, ...(tr ? { tr } : {}), ...(ami ? { ami: 1, code } : {}), ...(live && f !== uid && this.peut(uid, f, 'w') ? { live } : {}), ...(f !== uid && this.peut(uid, f, 'i') ? { inv: 1 } : {}) }; });
      return { list: list.sort((a, b) => Number(a.uid === uid) - Number(b.uid === uid) || ord.indexOf(a.st) - ord.indexOf(b.st)) };
    },
    /** Qui peut l'inviter (i), qui peut regarder ses parties (w) : tout le monde, ou ses amis seulement. */
    priv(uid, m) { const k = m.k === 'i' || m.k === 'w' ? m.k : null, u = this.user(uid); if (!k) return 'Réglage inconnu.'; const p = { ...u.p.priv }; if (m.v) p[k] = 1; else delete p[k]; u.p.priv = p; this.save(u); this.send(uid, this.me(uid)); },
    block(uid, m, now) {
      const f = String(m.uid); if (f === uid || !this.sql.exec('SELECT id FROM users WHERE id=?', f).toArray().length) return 'Joueur introuvable.';
      if (m.on === false) { this.sql.exec('DELETE FROM blocks WHERE a=? AND b=?', uid, f); this.send(uid, this.me(uid)); return {}; }
      this.sql.exec('INSERT OR IGNORE INTO blocks VALUES(?,?,?)', uid, f, now); this.sql.exec('DELETE FROM friends WHERE (a=? AND b=?) OR (a=? AND b=?)', uid, f, f, uid); this.sql.exec('DELETE FROM inv WHERE (t=? AND f=?) OR (t=? AND f=?)', uid, f, f, uid);
      const r = this.matchOf(uid); if (r && this.watch.get(f)?.mid === r.m.id) { this.unwatch(f); this.send(f, { t: 'void', mid: r.m.id, by: '', eye: 1 }); }
      this.send(uid, this.me(uid)); this.send(uid, this.friends(uid)); this.send(f, this.friends(f)); return {};
    },
    /** Signalement : un par joueur et par jour, dix par jour au plus. */
    report(uid, m, now) {
      const f = String(m.uid), why = WHY.includes(String(m.why)) ? String(m.why) : ''; if (!why || f === uid || !this.sql.exec('SELECT id FROM users WHERE id=?', f).toArray().length) return 'Signalement impossible.';
      const day = this.sql.exec('SELECT b FROM reports WHERE a=? AND ts>?', uid, now - 864e5).toArray(); if (day.some((r) => r.b === f)) return 'Tu as déjà signalé ce joueur aujourd’hui.'; if (day.length >= 10) return 'Tu as envoyé beaucoup de signalements aujourd’hui.';
      const r = this.matchOf(uid) ?? this.runs.get(this.watch.get(uid)?.mid ?? ''), ctx = (r ? this.talks.get(r.m.id) ?? [] : []).filter((d) => d.uid === f).slice(-5).map((d) => d.txt).join(' / ').slice(0, 600);
      this.sql.exec('INSERT INTO reports VALUES(?,?,?,?,?)', uid, f, why, ctx, now); this.plaintes.push({ a: uid, an: this.user(uid).name, b: f, bn: this.user(f).name, why, ctx }); return {};
    },
    unfriend(uid, m) { const f = String(m.uid); this.sql.exec('DELETE FROM friends WHERE (a=? AND b=?) OR (a=? AND b=?)', uid, f, f, uid); this.send(uid, this.friends(uid)); this.send(f, this.friends(f)); },
    profile(uid, m) {
      const f = String(m.uid ?? uid); if (!this.sql.exec('SELECT id FROM users WHERE id=?', f).toArray().length) return 'Joueur introuvable.'; if (!this.peut(uid, f, 'w')) return 'Ce joueur réserve ses parties à ses amis.'; const u = this.user(f), p = u.p;
      const hist = this.sql.exec('SELECT m.data FROM mp JOIN matches m ON m.id=mp.id WHERE mp.uid=? ORDER BY mp.ts DESC LIMIT 25', f).toArray().map((r) => JSON.parse(r.data as string)), tours = this.sql.exec('SELECT tp.place,tp.ts,t.data FROM tp JOIN tours t ON t.id=tp.id WHERE tp.uid=? ORDER BY tp.ts DESC LIMIT 15', f).toArray().map((r) => { const d = JSON.parse(r.data as string); return { place: r.place, ts: r.ts, lig: !!d.lig, size: d.size, team: d.team, diff: d.diff, r: d.r }; });
      const duos = this.sql.exec('SELECT * FROM duos WHERE (a=? OR b=?) AND w+x>0 ORDER BY w+x DESC LIMIT 8', f, f).toArray().map((r) => ({ w: r.w, l: r.x, mate: this.mini((r.a === f ? r.b : r.a) as string) })); return { ...this.mini(f), code: f === uid ? u.code : null, created: u.created, tot: p.tot, best: p.best, balls: pr.ownedBalls(p), ach: p.ach, rank: this.row(f), seasons: p.seasons.map(({ g: _g, ...s }) => s), ...(p.sp ? { season: { season: p.sp.n, peak: p.sp.peak } } : {}), hist, tours, duos, st: statsOf(p.up, p.ball, p.balls[p.ball]?.lvl ?? 1) };
    },
    films(uid, m) {
      const f = String(m.uid ?? uid); if (!this.sql.exec('SELECT id FROM users WHERE id=?', f).toArray().length) return 'Joueur introuvable.'; if (!this.peut(uid, f, 'w')) return 'Ce joueur réserve ses parties à ses amis.';
      const list = this.sql.exec('SELECT id,kind,data FROM films WHERE uid=? ORDER BY kind DESC,score DESC,ts DESC', f).toArray().map((r) => ({ id: r.id as string, kind: r.kind as 0 | 1, d: JSON.parse(r.data as string) as Film })).filter((r) => valid(r.d)); return { list: list.map((r) => cardOf(r.id, r.kind, r.d)) };
    },
    film(uid, m) {
      const r = this.sql.exec('SELECT uid,data FROM films WHERE id=?', String(m.f)).toArray()[0]; if (!r) return 'Ce replay n’est plus disponible.'; if (!this.peut(uid, r.uid as string, 'w')) return 'Ce joueur réserve ses parties à ses amis.';
      const d = JSON.parse(r.data as string) as Film; return valid(d) ? { film: d } : 'Ce replay date d’une ancienne version du jeu.';
    },
    /** Classement mondial : tous les comptes inscrits, jamais les adversaires virtuels. Un compte sans match classé compte pour ses points de départ. */
    ladder(uid) {
      const me = this.board('uid=?', uid)[0], at = me.n as number, fr = new Set(this.friendIds(uid)), l = this.board('n<=30 OR n BETWEEN ? AND ? OR uid IN (SELECT CASE WHEN a=? THEN b ELSE a END FROM friends WHERE ok=1 AND (a=? OR b=?))', at - 3, at + 3, uid, uid, uid);
      return { total: this.sql.exec('SELECT COUNT(*) AS n FROM users').one().n as number, me, top: l.filter((x) => (x.n as number) <= 30), near: at > 30 ? l.filter((x) => (x.n as number) > 30 && Math.abs((x.n as number) - at) <= 3) : [], friends: l.filter((x) => x.uid === uid || fr.has(x.uid as string)) };
    },
    /** Recherche d'un joueur par pseudo, parmi tous les comptes : les pseudos qui commencent ainsi d'abord. */
    find(uid, m) {
      const q = String(m.q ?? '').trim().slice(0, 20).toLowerCase(); if (q.length < 2) return 'Écris au moins deux lettres.'; const k = q.replace(/[\\%_]/g, (c) => '\\' + c);
      return { q, rows: this.board(`uid IN (SELECT id FROM users WHERE LOWER(name) LIKE ? ESCAPE '\\' ORDER BY LOWER(name) LIKE ? ESCAPE '\\' DESC, LENGTH(name), name LIMIT 20)`, '%' + k + '%', k + '%') };
    },
    /** Classement d'un événement, en cours ou terminé : l'historique est conservé. */
    evladder(uid, m) { const id = String(m.ev), rows = this.sql.exec('SELECT uid,pts,w,n FROM evpts WHERE ev=? ORDER BY pts DESC, ts LIMIT 50', id).toArray().map((r) => ({ ...this.mini(r.uid as string), rating: r.pts, w: r.w, n: r.n })), mine = this.sql.exec('SELECT pts FROM evpts WHERE ev=? AND uid=?', id, uid).toArray()[0]; return { rows, mine: mine ? { pts: mine.pts, rank: 1 + (this.sql.exec('SELECT COUNT(*) AS n FROM evpts WHERE ev=? AND pts>?', id, mine.pts).one().n as number) } : null }; },
    sync(uid, _m, now) { const r = this.matchOf(uid) ?? this.runs.get(this.watch.get(uid)?.mid ?? ''); return { match: r ? this.view(r.m) : null, now }; },
    /** Fiche publique d'un joueur, ouverte en touchant sa photo. */
    card(uid, m) {
      if (m.bot) { const q = RIVALS.find((r) => r.name === m.bot); if (!q) return 'Joueur introuvable.'; return { ...this.ficheBot({ id: q.id, name: q.name, r: q.r, diff: diffOf(q.r), profile: q.profile } as Bot), lvl: q.lvl, ball: q.ball, st: statsOf(q.up, q.ball, q.blvl), rec: this.recentBot(q.id) }; }
      const f = String(m.uid); if (!this.sql.exec('SELECT id FROM users WHERE id=?', f).toArray().length) return 'Joueur introuvable.'; const u = this.user(f), t = u.p.tot, row = this.row(f), x = this.sql.exec('SELECT a,ok FROM friends WHERE (a=? AND b=?) OR (a=? AND b=?)', uid, f, f, uid).toArray()[0];
      const xp = pr.levelOf(u.p.xp); return { ...this.mini(f), xp: xp.into / xp.need, ball: u.p.skin || u.p.ball, rank: { rating: row.rating, peak: row.peak, streak: row.streak, best: row.best }, games: t.games, wins: t.wins, losses: t.losses, fins: t.fins, shots: t.shots, hio: t.hio, tours: t.tourWins, st: statsOf(u.p.up, u.p.ball, u.p.balls[u.p.ball]?.lvl ?? 1), rec: this.recent(f), n: this.board('uid=?', f)[0]?.n, created: u.created, ...this.vu(uid, f, !!x?.ok), rel: f === uid ? 'me' : this.sql.exec('SELECT a FROM blocks WHERE a=? AND b=?', uid, f).toArray().length ? 'bloc' : x ? (x.ok ? 'ok' : x.a === uid ? 'wait' : 'ask') : 'none' };
    },
  };
}
