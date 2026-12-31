type Msg = Record<string, any>;
const BASE = new URL('.', location.href).pathname;
export const api = async (path: string, body?: Msg): Promise<Msg> => {
  try { const r = await fetch(BASE + 'api/' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}); return await r.json(); }
  catch { return { error: 'Pas de connexion au serveur.' }; }
};
/** WebSocket avec reconnexion automatique et horloge synchronisée sur le serveur. */
export class Net {
  crowd = 0; onCrowd: () => void = () => {}; async shop(_op: 'shop' | 'pay' | 'legal' | 'orders' | 'renounce', _m: Msg = {}): Promise<Msg> { return { on: false }; }
  ws: WebSocket | null = null; up = false; rtt = 0; private off = Date.now() - performance.now(); private best = 1e9; private samples = 0; private n = 0; private wait = new Map<number, (m: Msg) => void>(); private tries = 0; private timer = 0; private lastIn = 0; stopped = true;
  on: (m: Msg) => void = () => {}; state: (up: boolean) => void = () => {}; denied: () => void = () => {};
  now() { return performance.now() + this.off; }
  /** Horloge du serveur avant même l'ouverture de la connexion. */
  skew(now: number) { this.off = now - performance.now(); }
  start() { this.stopped = false; this.open(); }
  stop() { this.stopped = true; this.ws?.close(); }
  private open() {
    clearTimeout(this.timer); if (this.stopped || (this.ws && this.ws.readyState < 2)) return;
    const ws = new WebSocket(`${location.protocol === 'http:' ? 'ws' : 'wss'}://${location.host}${BASE}api/ws`); this.ws = ws;
    ws.onopen = () => { this.lastIn = performance.now(); this.best = 1e9; this.samples = 0; this.ping(); };
    ws.onmessage = (e) => {
      if (this.ws !== ws) return; this.lastIn = performance.now(); const m = JSON.parse(e.data);
      if (m.t === 'pong') { const rtt = performance.now() - m.c; this.rtt = rtt; this.best += 2; if (rtt <= this.best) { this.best = rtt; this.off = m.now + rtt / 2 - performance.now(); } if (++this.samples < 6) setTimeout(() => this.ping(), 120); if (!this.up) { this.up = true; this.tries = 0; this.state(true); } return; }
      if (m.t === 're') { this.wait.get(m.id)?.(m); this.wait.delete(m.id); return; }
      if (m.now && this.best > 1e8) this.off = m.now - performance.now();
      this.on(m);
    };
    ws.onclose = (e) => { if (this.ws !== ws) return; this.ws = null; const was = this.up; this.up = false; for (const f of this.wait.values()) f({ error: 'Connexion interrompue.' }); this.wait.clear(); if (e.code === 4001) { this.stopped = true; this.denied(); return; } if (was) this.state(false); this.timer = window.setTimeout(() => this.open(), Math.min(8000, 300 * 1.7 ** this.tries++)); };
  }
  away(on: boolean) { if (this.up) this.ws?.send(JSON.stringify({ t: 'away', on })); }
  private ping() { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ t: 'ping', c: performance.now() })); }
  /** Appelé chaque seconde : détecte les connexions mortes (fréquent sur mobile après une mise en veille). */
  beat() { if (this.stopped) return; if (!this.ws) return; const q = performance.now() - this.lastIn; if (q > 9000) { const w = this.ws; this.ws = null; w.close(); if (this.up) { this.up = false; this.state(false); } this.open(); } else if (q > 2500 || performance.now() % 5000 < 1000) this.ping(); }
  wake() { if (this.stopped) return; this.tries = 0; if (!this.ws) this.open(); else { this.lastIn = Math.min(this.lastIn, performance.now() - 6500); this.ping(); } }
  /** Visée en direct : ici, le serveur relaie. */
  live(_id: string | null) {}
  aim(_s: number, d: number[] | null) { this.send('aim', { d }); }
  send(t: string, m: Msg = {}) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ t, ...m })); }
  ask(t: string, m: Msg = {}): Promise<Msg> { return new Promise((ok) => { if (this.ws?.readyState !== 1) return ok({ error: 'Connexion en cours…' }); const id = ++this.n; this.wait.set(id, ok); this.ws.send(JSON.stringify({ t, id, ...m })); }); }
}
export const net = new Net();
