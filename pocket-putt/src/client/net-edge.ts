/** Variante de net.ts pour l'hébergement Supabase : envoi par HTTP, réception par Supabase Realtime. Même interface. */
declare const __EDGE__: { fn: string; rt: string; key: string };
type Msg = Record<string, any>;
interface Pack { q: number; m: Msg[]; w: number | null; r?: number; o?: number; gone?: boolean; denied?: boolean; error?: string; n: number; d: number }
const hex = (n: number) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => x.toString(16).padStart(2, '0')).join('');
let tk = localStorage.getItem('ppl.tk') ?? '';
async function post(b: Msg, keep = false): Promise<Msg> { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000); try { const r = await fetch(__EDGE__.fn, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b), signal: c.signal, keepalive: keep }); return await r.json(); } finally { clearTimeout(t); } }
export const api = async (path: string, body?: Msg): Promise<Msg> => {
  for (let k = 0; ; k++) try { const r = await post({ op: 'api', path, body, tk }); if (r.retry && k < 2) continue; if (r.tk) { tk = r.tk; localStorage.setItem('ppl.tk', tk); } if (path === 'logout') { tk = ''; localStorage.removeItem('ppl.tk'); } if (r.n) r.now ??= r.n; return r; }
  catch { if (k < 1) continue; return { error: 'Pas de connexion au serveur.' }; }
};
export class Net {
  ws: { close(): void } | null = null; up = false; rtt = 0; /** vrais joueurs connectés, selon le serveur */ crowd = 0; onCrowd: () => void = () => {}; stopped = true; on: (m: Msg) => void = () => {}; state: (up: boolean) => void = () => {}; denied: () => void = () => {};
  private rt: WebSocket | null = null; private c = ''; private old = ''; private off = Date.now() - performance.now(); private best = 1e9; private n = 0; private wait = new Map<number, (m: Msg) => void>(); private box: Msg[] = []; private busy = false;
  private seq = 0; private late = new Map<number, Pack>(); private gap = 0; private tries = 0; private timer = 0; private tickT = 0; private wakeAt: number | null = null; private rank = 0; private lastBeat = 0; private lastIn = 0; private ref = 0; private opening = false; private bad = 0;
  now() { return performance.now() + this.off; }
  skew(now: number) { this.off = now - performance.now(); }
  start() { this.stopped = false; this.open(); }
  stop() { this.stopped = true; this.drop(false); }
  /** Rejoint d'abord son canal, puis s'annonce : aucun message ne peut être manqué entre les deux. */
  private open() {
    clearTimeout(this.timer); if (this.stopped || this.rt) return; this.c = hex(16); const c = this.c, ws = new WebSocket(`${__EDGE__.rt}?apikey=${__EDGE__.key}&vsn=1.0.0`); this.rt = ws; this.ws = { close: () => this.drop() }; this.opening = true; const give = window.setTimeout(() => { if (this.rt === ws && !this.up) this.drop(); }, 12000);
    ws.onopen = () => ws.send(JSON.stringify({ topic: 'realtime:ppl-' + c, event: 'phx_join', payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, postgres_changes: [], private: false } }, ref: '1', join_ref: '1' }));
    ws.onmessage = async (e) => {
      if (this.rt !== ws) return; this.lastIn = performance.now(); const m = JSON.parse(e.data);
      if (this.room && m.topic === 'realtime:ppl-v-' + this.room) { if (m.event === 'broadcast' && m.payload?.event === 'a') { const p = m.payload.payload; if (p) this.on({ t: 'live', s: p.s, d: p.d }); } return; }
      if (m.topic?.startsWith('realtime:ppl-v-')) return;
      if (m.event === 'broadcast' && m.payload?.event === 'm') { const p = m.payload.payload as Pack; if (p.gone) this.drop(); else this.take(p); return; }
      if (m.event === 'phx_close' || m.event === 'phx_error') { this.drop(); return; }
      if (m.event === 'phx_reply' && m.ref === '1' && this.opening) {
        this.opening = false; if (m.payload?.status !== 'ok') { this.drop(); return; }
        try { const t = performance.now(), r = (await post({ op: 'open', tk, c, old: this.old, h: document.hidden ? 1 : 0 })) as Pack; if (this.rt !== ws) return; clearTimeout(give); if (r.denied) { this.stopped = true; this.drop(false); this.denied(); return; } if (!Array.isArray(r.m)) { this.drop(); return; } this.clock(r, t); this.old = c; this.seq = 0; this.tries = 0; this.lastBeat = performance.now(); this.up = true; this.state(true); this.enter(); this.take(r); void this.flush(); } catch { this.drop(); }
      }
    };
    ws.onclose = () => { if (this.rt === ws) this.drop(); };
  }
  private drop(again = true) {
    const ws = this.rt; this.rt = null; this.ws = null; this.opening = false; try { ws?.close(); } catch { /* déjà fermé */ } clearTimeout(this.gap); this.gap = 0; clearTimeout(this.tickT); this.late.clear(); this.box = []; const was = this.up; this.up = false; for (const f of this.wait.values()) f({ error: 'Connexion interrompue.' }); this.wait.clear();
    if (was) this.state(false); clearTimeout(this.timer); if (again && !this.stopped) this.timer = window.setTimeout(() => this.open(), Math.min(8000, 250 * 1.7 ** this.tries++));
  }
  private clock(r: Msg, t: number) { const rtt = Math.max(1, performance.now() - t - (r.d ?? 0)); this.rtt = rtt; this.best += 4; if (rtt <= this.best) { this.best = rtt; this.off = r.n + rtt / 2 - performance.now(); } }
  /** Remet les paquets dans l'ordre. Un trou qui dure signifie un message perdu : on se resynchronise entièrement. */
  private take(p: Pack) {
    if (p.o !== undefined && p.o !== this.crowd) { this.crowd = p.o; this.onCrowd(); } if (p.r !== undefined) this.rank = p.r; if (p.w !== undefined) this.plan(p.w); if (p.m?.length) { if (p.q < this.seq) return; this.late.set(p.q, p); }
    for (let x; (x = this.late.get(this.seq)); ) { this.late.delete(this.seq); this.seq += x.m.length; for (const m of x.m) if (m.t === 're') { this.wait.get(m.id)?.(m); this.wait.delete(m.id); } else if (m.t !== 'pong') this.on(m); }
    if (!this.late.size && !(p.q > this.seq)) { clearTimeout(this.gap); this.gap = 0; } else if (!this.gap) this.gap = window.setTimeout(() => { this.gap = 0; this.drop(); }, 2500);
  }
  /** Réveille le serveur quand un bot doit tirer ou qu'une manche se termine. Un seul joueur suffit, les autres servent de secours. */
  private plan(w: number | null) { clearTimeout(this.tickT); this.wakeAt = w; if (w === null || !this.up) return; this.tickT = window.setTimeout(() => void this.tick(w), Math.max(20, w - this.now() - this.rtt / 2 - 60 + (this.rank ? 350 + 250 * Math.min(4, this.rank) : 0))); }
  private async tick(w: number) { const c = this.c, t = performance.now(); try { const r = (await post({ op: 'tick', c })) as Pack; if (c !== this.c || !this.up) return; this.after(r, t); } catch { if (c === this.c && this.wakeAt === w) this.tickT = window.setTimeout(() => void this.tick(w), 500); } }
  private after(r: Pack, t: number) { if (r.gone) { this.drop(); return; } if (r.error) { this.plan(this.now() + Math.min(8000, 500 * 1.7 ** this.bad++)); return; } this.bad = 0; this.clock(r, t); this.lastBeat = performance.now(); if (r.m) this.take(r); }
  beat() {
    if (this.stopped) return; if (!this.rt) return; const q = performance.now(); if (!this.up) return; if (q - this.lastIn > 38000) { this.drop(); return; } if (Math.floor(q / 1000) % 15 === 0 && this.rt.readyState === 1) this.rt.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(100 + ++this.ref) }));
    if (q - this.lastBeat > (document.body.classList.contains('playing') ? 3500 : 5500) && !document.hidden) void this.ping();
  }
  private async ping() { this.lastBeat = performance.now(); const c = this.c, t = performance.now(); try { const r = (await post({ op: 'beat', c })) as Pack; if (c === this.c && this.up) this.after(r, t); } catch { if (c === this.c && this.up) this.drop(); } }
  wake() { if (this.stopped) return; this.tries = 0; if (!this.rt) this.open(); else if (this.up) void this.ping(); }
  /** Prévient le serveur que le jeu passe à l'arrière-plan ou revient : c'est ce qui décide entre une annonce dans le jeu et une notification. */
  private veil: Promise<unknown> = Promise.resolve();
  away(on: boolean) { const c = this.c, f = async () => { if (!this.up || c !== this.c) return; const t = performance.now(); try { const r = (await post({ op: 'away', c, on }, true)) as Pack; if (c === this.c && this.up) this.after(r, t); } catch { /* le prochain signe de vie suffira */ } }; if (on) this.veil = f(); else this.veil = this.veil.then(f); }
  /** Canal du match, entre joueurs : la visée passe directement d'un téléphone à l'autre, sans solliciter le serveur de jeu. */
  private room: string | null = null;
  live(id: string | null) { if (id === this.room) return; if (this.room && this.rt?.readyState === 1) this.rt.send(JSON.stringify({ topic: 'realtime:ppl-v-' + this.room, event: 'phx_leave', payload: {}, ref: 'v0' })); this.room = id; this.enter(); }
  private enter() { if (this.room && this.up && this.rt?.readyState === 1) this.rt.send(JSON.stringify({ topic: 'realtime:ppl-v-' + this.room, event: 'phx_join', payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, postgres_changes: [], private: false } }, ref: 'v1', join_ref: 'v1' })); }
  aim(s: number, d: number[] | null) { if (this.room && this.up && this.rt?.readyState === 1) this.rt.send(JSON.stringify({ topic: 'realtime:ppl-v-' + this.room, event: 'broadcast', payload: { type: 'broadcast', event: 'a', payload: { s, d } }, ref: 'v2', join_ref: 'v1' })); }
  send(t: string, m: Msg = {}) { if (!this.up) return; if (t === 'bye') { void post({ op: 'bye', c: this.c }, true).catch(() => {}); this.drop(false); return; } this.box.push({ t, ...m }); void this.flush(); }
  ask(t: string, m: Msg = {}): Promise<Msg> { return new Promise((ok) => { if (!this.up) return ok({ error: 'Connexion en cours…' }); const id = ++this.n; this.wait.set(id, ok); this.box.push({ t, id, ...m }); void this.flush(); }); }
  /** Boutique : ces demandes passent hors de la file du jeu, car elles attendent Stripe. */
  async shop(op: 'shop' | 'pay' | 'legal' | 'orders' | 'renounce', m: Msg = {}): Promise<Msg> { if (!this.up) return { error: 'Connexion en cours…' }; try { return await post({ op, c: this.c, ...m }); } catch { return { error: 'Pas de réponse du serveur. Réessaie.' }; } }
  private async flush() {
    if (this.busy) return; this.busy = true;
    try { while (this.box.length && this.up) { const m = this.box.splice(0, 20), c = this.c, b = hex(8); for (let k = 0; ; k++) { const t = performance.now(); try { const r = (await post({ op: 'msg', c, b, m })) as Pack; if (c !== this.c || !this.up) break; if (r.error && k < 3) continue; this.after(r, t); break; } catch { if (c !== this.c) break; if (k >= 2) { this.drop(); break; } } } } }
    finally { this.busy = false; }
  }
}
export const net = new Net();
