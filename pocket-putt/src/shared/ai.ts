/**
 * Bots. Ils passent par le même simulateur, les mêmes tirs et les mêmes caractéristiques que les humains :
 * ils imaginent des tirs, les simulent, évaluent où la balle finirait, puis tirent avec une main plus ou moins sûre.
 */
import { H, inPoly, W, type Course } from './course.ts';
import { BALL_R, compile, FRICTION, HZ, MODS, segDist2, simulate, surfaceAt, type Compiled, type Params, type Shot, type SimResult } from './physics.ts';

const C = 12, NX = W / C, NY = H / C, INF = 1e9;
export interface Nav { d: Float32Array }
const navs = new WeakMap<Course, Nav>();

/** Distance restante jusqu'au trou, en contournant les murs (Dijkstra sur grille). */
export function nav(c: Course): Nav {
  const hit = navs.get(c);
  if (hit) return hit;
  const cc = compile(c), cost = new Float32Array(NX * NY);
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
    const px = (x + 0.5) * C, py = (y + 0.5) * C, i = y * NX + x;
    let k = 1;
    if (!inPoly(c.outline, px, py) || c.solids?.some((s) => inPoly(s.p, px, py))) k = 0;
    else {
      const s = surfaceAt(c, px, py);
      if (s === 'water' || cc.caps.some((q) => segDist2(px, py, q) < (q.r + BALL_R - 2) ** 2)) k = 0;
      else if (s === 'sand') k = 2.6; else if (s === 'mud') k = 1.8; else if (s === 'snow') k = 2.3;
      // Une porte souvent fermée « coûte » le temps d'attente moyen.
      if (k) for (const m of c.movers ?? []) if (m.k === 'gate' && segDist2(px, py, { ax: m.a[0], ay: m.a[1], bx: m.b[0], by: m.b[1] }) < 144) k += (1 - m.open / m.period) * 22;
    }
    cost[i] = k;
  }
  const d = new Float32Array(NX * NY).fill(INF), done = new Uint8Array(NX * NY);
  const cell = (x: number, y: number) => Math.min(NY - 1, Math.max(0, Math.floor(y / C))) * NX + Math.min(NX - 1, Math.max(0, Math.floor(x / C)));
  const near = (p: readonly number[]) => {
    let best = cell(p[0], p[1]), bd = INF;
    if (cost[best]) return best;
    for (let i = 0; i < cost.length; i++) if (cost[i]) { const q = (((i % NX) + 0.5) * C - p[0]) ** 2 + ((Math.floor(i / NX) + 0.5) * C - p[1]) ** 2; if (q < bd) { bd = q; best = i; } }
    return best;
  };
  const links = [...(c.links ?? []).map(([a, b]) => [near(a), near(b), 330]), ...(c.portals ?? []).flatMap((p) => [[near(p.a), near(p.b), 30], ...(p.twoWay ? [[near(p.b), near(p.a), 30]] : [])])];
  d[near(c.hole)] = 0;
  for (;;) {
    let u = -1, m = INF;
    for (let i = 0; i < d.length; i++) if (!done[i] && d[i] < m) { m = d[i]; u = i; }
    if (u < 0) break;
    done[u] = 1;
    const ux = u % NX, uy = Math.floor(u / NX);
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      const x = ux + ox, y = uy + oy;
      if ((!ox && !oy) || x < 0 || y < 0 || x >= NX || y >= NY) continue;
      const v = y * NX + x;
      if (!cost[v] || (ox && oy && (!cost[uy * NX + x] || !cost[y * NX + ux]))) continue;
      const nd = m + C * (ox && oy ? 1.414 : 1) * (cost[u] + cost[v]) * 0.5;
      if (nd < d[v]) d[v] = nd;
    }
    for (const [a, b, k] of links) if (b === u && m + k < d[a]) d[a] = m + k;
  }
  // Cases inaccessibles (contre un mur) : on reprend la meilleure voisine.
  const out = d.slice();
  for (let pass = 0; pass < 2; pass++) { const src = out.slice(); for (let i = 0; i < d.length; i++) if (src[i] >= INF) {
    let m = INF; const ix = i % NX, iy = Math.floor(i / NX);
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) { const x = ix + ox, y = iy + oy; if (x >= 0 && y >= 0 && x < NX && y < NY) m = Math.min(m, src[y * NX + x]); }
    if (m < INF) out[i] = m + 14;
  } }
  const n = { d: out };
  navs.set(c, n);
  return n;
}
/** Distance interpolée en un point. */
export function distAt(n: Nav, x: number, y: number): number {
  const gx = Math.max(0, Math.min(NX - 1.001, x / C - 0.5)), gy = Math.max(0, Math.min(NY - 1.001, y / C - 0.5));
  const ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy;
  let s = 0, w = 0;
  for (const [ox, oy, k] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) {
    const v = n.d[(iy + oy) * NX + ix + ox];
    if (v < INF && k > 0) { s += v * k; w += k; }
  }
  return w > 0.01 ? s / w : 900;
}

export interface BotCfg { diff: number; profile: number }
interface Skill { sims: number; bounces: number; ang: number; pow: number; think: [number, number]; robust: number; blunder: number; waits: number[] }
const SKILL: Skill[] = [
  { sims: 46, bounces: 1, ang: 0.075, pow: 0.13, think: [1.7, 3.0], robust: 0, blunder: 0.14, waits: [0] },
  { sims: 110, bounces: 2, ang: 0.042, pow: 0.075, think: [1.15, 2.1], robust: 0, blunder: 0.06, waits: [0] },
  { sims: 220, bounces: 4, ang: 0.021, pow: 0.04, think: [0.8, 1.5], robust: 3, blunder: 0.03, waits: [0, 0.5] },
  { sims: 380, bounces: 7, ang: 0.011, pow: 0.022, think: [0.55, 1.05], robust: 4, blunder: 0.012, waits: [0, 0.35, 0.8] },
  { sims: 560, bounces: 10, ang: 0.0055, pow: 0.012, think: [0.35, 0.75], robust: 5, blunder: 0.004, waits: [0, 0.25, 0.6, 1] },
];
/** Prudent, Agressif, Rapide, Technique, Opportuniste */
const STYLE = [
  { think: 1.15, noise: 0.95, risk: 1.7, bounce: -1, robust: 2 },
  { think: 0.9, noise: 1.08, risk: 0.45, bounce: 1, robust: -1 },
  { think: 0.66, noise: 1.22, risk: 0.9, bounce: 0, robust: -1 },
  { think: 1.12, noise: 0.82, risk: 1, bounce: 2, robust: 1 },
  { think: 1, noise: 1, risk: 0.8, bounce: 1, robust: 0 },
];
export interface BotView {
  c: Course; x: number; y: number; /** premier tick où la balle est jouable */ from: number;
  P: Params; cfg: BotCfg; /** masque des pouvoirs « prochain tir » disponibles */ mods: number;
  /** vrai si un adversaire a fini ou va finir : le bot accepte plus de risque */ behind: boolean;
}
export type Rng = () => number;
const gauss = (r: Rng) => { let s = 0; for (let i = 0; i < 6; i++) s += r(); return (s - 3) * 1.41; };

/** Estimation du temps restant (s) après un tir. */
function value(n: Nav, cc: Compiled, r: SimResult, from: number, risk: number, sees: boolean): number {
  const t = (r.end - from) / HZ;
  if (r.holed) return t;
  let v = t + (r.water ? 1.2 * risk : 0);
  const d = distAt(n, r.x, r.y);
  v += 1.7 + d / 170;
  if (!r.water && sees && d < 260 && !clear(cc, r.x, r.y, cc.holeX, cc.holeY)) v += 0.55;
  if (sees) { const s = surfaceAt(cc.c, r.x, r.y); if (s === 'sand' || s === 'mud' || s === 'snow') v += 0.5; }
  if (!r.stopped) v += 2;
  return v;
}
export function clear(cc: Compiled, x0: number, y0: number, x1: number, y1: number): boolean {
  const l = Math.sqrt((x1 - x0) ** 2 + (y1 - y0) ** 2), n = Math.ceil(l / 6);
  for (let i = 1; i < n; i++) {
    const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
    for (const q of cc.caps) if (segDist2(x, y, q) < (q.r + BALL_R - 0.5) ** 2) return false;
    if (surfaceAt(cc.c, x, y) === 'water') return false;
  }
  return true;
}
/** Vitesse initiale nécessaire pour parcourir d sur l'herbe. */
function speedFor(d: number, P: Params): number {
  const { a, k } = FRICTION.grass;
  let lo = 0, hi = P.vmax;
  for (let i = 0; i < 14; i++) { const v = (lo + hi) / 2; if (v / k - (a / (k * k)) * Math.log(1 + (k * v) / a) < d) lo = v; else hi = v; }
  return hi;
}
interface Cand { a: number; p: number; w: number; s: number; mods: number }

/** Générateur : rend la main après chaque petit lot de simulations, pour ne jamais bloquer le serveur. */
export function* think(v: BotView, rnd: Rng): Generator<void, { shot: Shot; expected: number }> {
  const sk = SKILL[v.cfg.diff], st = STYLE[v.cfg.profile], cc = compile(v.c), n = nav(v.c);
  yield;
  const delay = Math.round((sk.think[0] + rnd() * (sk.think[1] - sk.think[0])) * st.think * HZ), t0 = v.from + delay;
  const risk = st.risk * (v.behind ? 0.5 : 1), maxB = Math.max(1, sk.bounces + st.bounce), sees = v.cfg.diff >= 2;
  const cur = distAt(n, v.x, v.y), cands: Cand[] = [];
  const mk = (a: number, p: number, w: number, mods: number): Shot => {
    p = Math.max(0.04, Math.min(1, p));
    let dx = Math.round(Math.cos(a) * p * 1000), dy = Math.round(Math.sin(a) * p * 1000);
    while (dx * dx + dy * dy > 1e6) { dx -= Math.sign(dx); dy -= Math.sign(dy); }
    return { tick: t0 + Math.round(w * HZ), dx, dy, mods };
  };
  const evalAt = (a: number, p: number, w: number, mods: number) => {
    const r = simulate(cc, v.x, v.y, mk(a, p, w, mods), v.P, { maxBounces: maxB });
    return w + value(n, cc, r, t0 + w * HZ, risk, sees);
  };
  let used = 0;
  const test = (a: number, p: number, w: number, mods = 0) => { p = Math.max(0.05, Math.min(1, p)); used++; const s = evalAt(a, p, w, mods); cands.push({ a, p, w, s, mods }); };
  const wait = () => sk.waits[Math.floor(rnd() * sk.waits.length)];
  // 1. Tir direct vers le trou, dosé.
  const hx = cc.holeX - v.x, hy = cc.holeY - v.y, hd = Math.sqrt(hx * hx + hy * hy), ha = Math.atan2(hy, hx);
  const base = speedFor(hd, v.P) / v.P.vmax;
  if (clear(cc, v.x, v.y, cc.holeX, cc.holeY)) { for (const k of [1.0, 1.12, 1.25]) test(ha, base * k, 0); yield; }
  // 2. Vers le point le plus lointain visible sur le chemin du trou.
  let gx = v.x, gy = v.y, wx = v.x, wy = v.y;
  for (let i = 0; i < 70; i++) {
    let bx = gx, by = gy, bd = distAt(n, gx, gy);
    for (let k = 0; k < 8; k++) { const ang = (k * Math.PI) / 4, x = gx + Math.cos(ang) * C, y = gy + Math.sin(ang) * C, d = distAt(n, x, y); if (d < bd) { bd = d; bx = x; by = y; } }
    if (bx === gx && by === gy) break;
    gx = bx; gy = by;
    if (clear(cc, v.x, v.y, gx, gy)) { wx = gx; wy = gy; }
  }
  if (wx !== v.x || wy !== v.y) {
    const a = Math.atan2(wy - v.y, wx - v.x), p = speedFor(Math.sqrt((wx - v.x) ** 2 + (wy - v.y) ** 2), v.P) / v.P.vmax;
    for (const k of [0.85, 1, 1.2]) for (const o of [-0.06, 0, 0.06]) { test(a + o, p * k, 0); if (used % 3 === 0) yield; }
  }
  // 3. Exploration : tout le cercle, avec une préférence pour l'avant.
  const explore = Math.floor(sk.sims * 0.6), rays = Math.max(12, Math.floor(explore / 3)), off = rnd();
  for (let i = 0; used < explore; i++) {
    const a = ((i + off) / rays) * Math.PI * 2 + (rnd() - 0.5) * 0.1;
    test(a, i < rays ? 1 : 0.25 + rnd() * 0.75, wait());
    if (used % 3 === 0) yield;
  }
  // 4. Raffinement des meilleures idées.
  cands.sort((a, b) => a.s - b.s);
  let sig = 0.12;
  while (used < sk.sims) {
    cands.sort((a, b) => a.s - b.s);
    if (cands.length > 60) cands.length = 60;
    const c = cands[Math.floor(rnd() * rnd() * Math.min(8, cands.length))];
    test(c.a + gauss(rnd) * sig, c.p * (1 + gauss(rnd) * sig), c.w);
    sig = Math.max(0.01, sig * 0.985);
    if (used % 3 === 0) yield;
  }
  cands.sort((a, b) => a.s - b.s);
  const na = sk.ang * st.noise, np = sk.pow * st.noise;
  // 5. Les bons bots préfèrent un tir qui reste bon même s'il part un peu de travers.
  let best = cands[0];
  const rob = Math.max(0, sk.robust + (sk.robust ? st.robust : 0));
  if (rob) {
    const picked: Cand[] = [];
    for (const c of cands) { if (picked.every((q) => Math.abs(q.a - c.a) > 0.03 || Math.abs(q.p - c.p) > 0.05)) picked.push(c); if (picked.length >= 6) break; }
    let bs = INF;
    for (const c of picked) {
      let s = c.s;
      for (let i = 0; i < rob; i++) { s += evalAt(c.a + gauss(rnd) * na, c.p * (1 + gauss(rnd) * np), c.w, 0); if (i % 3 === 2) yield; }
      s /= rob + 1;
      if (s < bs) { bs = s; best = c; }
    }
  }
  // 6. Un pouvoir n'est dépensé que s'il change vraiment le résultat.
  let mods = 0;
  if (v.mods && v.cfg.diff >= 1) {
    const need = v.cfg.profile === 4 ? 0.35 : 0.8;
    for (const m of [MODS.boost, MODS.protect, MODS.bounce, MODS.assist, MODS.shield]) if (v.mods & m) { const s = evalAt(best.a, best.p, best.w, m); if (s < best.s - need) { mods = m; best = { ...best, s }; } }
    yield;
  }
  // 7. La main tremble, selon le niveau. Les tirs très courts sont plus faciles.
  const blunder = rnd() < sk.blunder * st.noise ? 2.8 : 1, close = Math.min(1, 0.35 + cur / 260);
  return { shot: mk(best.a + gauss(rnd) * na * blunder * close, best.p * (1 + gauss(rnd) * np * blunder), best.w, mods), expected: best.s };
}
