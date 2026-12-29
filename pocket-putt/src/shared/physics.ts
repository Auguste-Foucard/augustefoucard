/**
 * Physique déterministe, partagée par le client, le serveur et les bots.
 *
 * Règles à respecter pour que tous les appareils calculent EXACTEMENT la même trajectoire :
 *  - pas fixe (120 Hz), aucun lien avec le framerate ;
 *  - uniquement + - * / et Math.sqrt/floor/abs/min/max (identiques sur tous les moteurs JS).
 *    Math.sin, Math.cos, Math.pow ou Math.hypot sont interdits ici.
 *  - une seule balle est frappée à la fois (tour par tour) ; celles qu'elle percute font partie du même calcul,
 *    donc un tir est entièrement calculable au départ, à partir de la position des balles posées.
 */
import { inShape, W, H, type Course, type Mover, type Surface } from './course.ts';

export const HZ = 120;
export const DT = 1 / HZ;
export const BALL_R = 7;
export const HOLE_R = 12;
export const MAX_TICKS = HZ * 12;
export const WATER_TICKS = 150;
const CELL = 30, GX = Math.ceil(W / CELL), GY = Math.ceil(H / CELL);
const VCAP = 1600;

export const FRICTION: Record<Exclude<Surface, 'water'>, { a: number; k: number }> = {
  grass: { a: 138, k: 0.58 }, sand: { a: 400, k: 3.9 }, ice: { a: 15, k: 0.2 }, mud: { a: 120, k: 2.5 }, snow: { a: 230, k: 2.9 },
};
/** Rebond : gain sur une touche légère, perte par unité de vitesse d'impact. */
export const SOFT = 0.045, HARD = 0.00013;
export const BOUNCE = { wood: 0.8, rubber: 1.14, stone: 0.62, candy: 0.93 };

/** Caractéristiques effectives d'une balle pendant une manche. */
export interface Params { vmax: number; brake: number; bounce: number; resist: number; capture: number; grip: number; aim: number; /** demi-angle de la zone de tir à pleine puissance (rad) ; absent = tir exact */ dev?: number }
/** Demi-angle de la zone de tir pour une puissance p (0 à 1) : un petit tir reste sûr, même avec peu de précision. */
export const spread = (P: Params, p: number) => (P.dev ?? 0) * (0.1 + 0.9 * p * Math.sqrt(p));
export const MODS = { boost: 1, protect: 2, bounce: 4, assist: 8, shield: 16 } as const;
/** dx, dy : entiers, norme ≤ 1000 (= pleine puissance). */
export interface Shot { tick: number; dx: number; dy: number; mods: number; anchor?: number }
export type EvKind = 'wall' | 'rubber' | 'stone' | 'candy' | 'mover' | 'sand' | 'mud' | 'snow' | 'ice' | 'splash' | 'boost' | 'portal' | 'lip' | 'hole' | 'anchor' | 'hit';
export interface SimEvent { k: EvKind; t: number; x: number; y: number; v: number; /** balle concernée, si ce n'est pas celle du tireur */ b?: number }
export interface SimResult {
  x: number; y: number; /** tick où tout est immobile */ end: number; /** tick où la balle du tireur s'arrête ou entre */ at: number;
  holed: boolean; water: boolean; bounces: number; stopped: boolean;
  /** plus petite distance au trou pendant le tir : information pure, sans effet sur la trajectoire */ miss: number;
  path: number[]; events: SimEvent[];
  /** ce que deviennent les autres balles */ others: OtherRes[];
}

interface Cap { ax: number; ay: number; bx: number; by: number; r: number; e: number; k: EvKind }
export interface Compiled { c: Course; caps: Cap[]; grid: Int16Array[]; holeX: number; holeY: number }

const cache = new WeakMap<Course, Compiled>();
export function compile(c: Course): Compiled {
  const hit = cache.get(c);
  if (hit) return hit;
  const caps: Cap[] = [];
  const add = (a: readonly number[], b: readonly number[], r: number, m: keyof typeof BOUNCE) =>
    caps.push({ ax: a[0], ay: a[1], bx: b[0], by: b[1], r, e: BOUNCE[m], k: m === 'wood' ? 'wall' : m });
  c.outline.forEach((p, i) => add(p, c.outline[(i + 1) % c.outline.length], 0, c.edge ?? 'wood'));
  c.solids?.forEach((s) => s.p.forEach((p, i) => add(p, s.p[(i + 1) % s.p.length], 0, s.m ?? 'wood')));
  c.bars?.forEach((b) => add(b.a, b.b, b.r ?? 5, b.m ?? 'wood'));
  c.bumps?.forEach((b) => add([b.x, b.y], [b.x, b.y], b.r, b.m ?? 'wood'));
  const grid: Int16Array[] = [];
  for (let gy = 0; gy < GY; gy++) for (let gx = 0; gx < GX; gx++) {
    const cx = (gx + 0.5) * CELL, cy = (gy + 0.5) * CELL, l: number[] = [];
    caps.forEach((k, i) => { if (Math.sqrt(segDist2(cx, cy, k)) < k.r + BALL_R + CELL * 0.71 + 5) l.push(i); });
    grid.push(Int16Array.from(l));
  }
  const out = { c, caps, grid, holeX: c.hole[0], holeY: c.hole[1] };
  cache.set(c, out);
  return out;
}
export function segDist2(x: number, y: number, s: { ax: number; ay: number; bx: number; by: number }): number {
  const ex = s.bx - s.ax, ey = s.by - s.ay, l = ex * ex + ey * ey;
  let u = l ? ((x - s.ax) * ex + (y - s.ay) * ey) / l : 0;
  u = u < 0 ? 0 : u > 1 ? 1 : u;
  const dx = x - s.ax - ex * u, dy = y - s.ay - ey * u;
  return dx * dx + dy * dy;
}

/** sin(2π·u), polynomial et déterministe (erreur < 1e-6). */
export function sinT(u: number): number {
  u -= Math.floor(u);
  let s = 1;
  if (u >= 0.5) { u -= 0.5; s = -1; }
  if (u > 0.25) u = 0.5 - u;
  const x = u * 6.283185307179586, y = x * x;
  return s * x * (1 + y * (-1 / 6 + y * (1 / 120 + y * (-1 / 5040 + y * (1 / 362880 - y / 39916800)))));
}

export interface MCap { ax: number; ay: number; bx: number; by: number; r: number }
/** Position des obstacles mobiles à un instant donné (en ticks, éventuellement fractionnaire pour le rendu). */
export function moverCaps(m: Mover, tick: number): MCap[] {
  const s = tick * DT;
  if (m.k === 'spin') {
    const out: MCap[] = [], base = s / m.period + (m.phase ?? 0);
    for (let i = 0; i < m.arms; i++) {
      const u = base + i / m.arms, cx = sinT(u + 0.25) * m.len, cy = sinT(u) * m.len;
      out.push({ ax: m.c[0], ay: m.c[1], bx: m.c[0] + cx, by: m.c[1] + cy, r: m.r });
    }
    return out;
  }
  if (m.k === 'gate') return gateOpen(m, tick) ? [] : [{ ax: m.a[0], ay: m.a[1], bx: m.b[0], by: m.b[1], r: m.r }];
  let u = s / m.period + (m.phase ?? 0);
  u -= Math.floor(u);
  const t = u < 0.5 ? 2 * u : 2 - 2 * u, q = t * t * (3 - 2 * t), ox = m.move[0] * q, oy = m.move[1] * q;
  return [{ ax: m.a[0] + ox, ay: m.a[1] + oy, bx: m.b[0] + ox, by: m.b[1] + oy, r: m.r }];
}
export function gateOpen(m: Extract<Mover, { k: 'gate' }>, tick: number): boolean {
  const u = (tick * DT) / m.period + (m.phase ?? 0);
  return (u - Math.floor(u)) * m.period < m.open;
}
export function pulseOn(p: [number, number] | undefined, tick: number): boolean {
  if (!p) return true;
  const u = (tick * DT) / p[0];
  return (u - Math.floor(u)) * p[0] < p[1];
}
export function surfaceAt(c: Course, x: number, y: number): Surface {
  const g = c.grounds;
  if (g) for (let i = g.length - 1; i >= 0; i--) if (inShape(g[i], x, y)) return g[i].s;
  return 'grass';
}

export interface SimOpts { record?: boolean; maxTicks?: number; maxBounces?: number; /** autres balles posées sur le terrain : elles peuvent être percutées */ others?: Other[] }
/** Une autre balle immobile. `k` l'identifie (numéro du joueur), `P` sont les caractéristiques de son propriétaire. */
export interface Other { k: number; x: number; y: number; P: Params }
export interface OtherRes { k: number; x: number; y: number; /** touchée pendant ce tir */ hit: boolean; holed: boolean; water: boolean; /** sa place est prise : elle quitte le terrain */ gone: boolean; /** tick où elle s'immobilise */ at: number; path: number[] }
/** Choc entre deux balles de même masse. */
export const HIT_E = 0.92;
/** Une balle percutée disparaît si celle du tireur s'arrête à moins de cette distance de l'endroit qu'elle occupait. */
export const PLACE = BALL_R * 3;

interface Body {
  k: number; P: Params; x: number; y: number; vx: number; vy: number; px: number; py: number; ox: number; oy: number;
  on: boolean; dead: boolean; holed: boolean; water: boolean; hit: boolean; at: number;
  mods: number; cap: number; anchor: number; lock: number; strong: boolean; onBoost: boolean; lip: boolean; last: Surface; ghost: number;
  miss2: number; bounces: number; hits: number; path: number[];
}
type Ev = ((b: Body, k: EvKind, t: number, x: number, y: number, v: number) => void) | null;
const NONE: Mover[] = [];
/** Une balle immobile n'est jamais bousculée : un obstacle qui la recouvre au départ est ignoré tant qu'il la touche. */
function ghosts(movers: Mover[], x: number, y: number, tick: number): number {
  let g = 0; movers.forEach((m, i) => { for (const k of moverCaps(m, tick)) if (segDist2(x, y, k) < (k.r + BALL_R) * (k.r + BALL_R)) g |= 1 << i; }); return g;
}
const body = (k: number, x: number, y: number, P: Params, mods: number, c: Course): Body => ({
  k, P, x, y, vx: 0, vy: 0, px: x, py: y, ox: x, oy: y, on: false, dead: false, holed: false, water: false, hit: false, at: 0,
  mods, cap: P.capture * (mods & MODS.assist ? 1.55 : 1), anchor: Infinity, lock: 0, strong: !!(mods & MODS.bounce), onBoost: false, lip: false, last: surfaceAt(c, x, y), ghost: 0, miss2: 1e9, bounces: 0, hits: 0, path: [],
});

/** Calcule un tir complet, du départ jusqu'à l'arrêt de toutes les balles touchées. */
export function simulate(cc: Compiled, sx: number, sy: number, shot: Shot, P: Params, o: SimOpts = {}): SimResult {
  const c = cc.c, rec = !!o.record, lim = o.maxTicks ?? MAX_TICKS, mods = shot.mods | 0, all = c.movers ?? NONE;
  const events: SimEvent[] = [], ev: Ev = rec ? (b, k, t, x, y, v) => { events.push(b.k < 0 ? { k, t, x, y, v } : { k, t, x, y, v, b: b.k }); } : null;
  const me = body(-1, sx, sy, P, mods, c), vm = (P.vmax * (mods & MODS.boost ? 1.25 : 1)) / 1000;
  me.vx = shot.dx * vm; me.vy = shot.dy * vm; me.on = true; if (shot.anchor !== undefined) me.anchor = shot.anchor;
  if (!(mods & MODS.shield)) me.ghost = ghosts(all, sx, sy, shot.tick);
  const bodies = [me]; if (o.others) for (const q of o.others) bodies.push(body(q.k, q.x, q.y, q.P, 0, c));
  const many = bodies.length > 1; if (rec) for (const b of bodies) { b.path.push(b.x, b.y); }
  let end = -1, stopped = true;
  for (let n = 0; n < lim; n++) {
    const tick = shot.tick + n; let live = false;
    for (const b of bodies) if (b.on) { step(cc, b, tick, b.k < 0 && mods & MODS.shield ? NONE : all, ev); if (b.on) live = true; }
    if (many && live && collide(bodies, tick, all, c, ev)) live = true;
    if (rec) for (const b of bodies) { b.path.push(b.x, b.y); }
    if (o.maxBounces !== undefined && me.bounces + me.hits > o.maxBounces) { end = tick; stopped = false; break; }
    if (!live) { end = tick; break; }
  }
  if (end < 0) { end = shot.tick + lim; stopped = lim === MAX_TICKS; for (const b of bodies) if (b.on) b.at = end; }
  const mine = me.water ? { x: sx, y: sy } : me; if (bodies.some((b) => b.water)) end = Math.max(end, ...bodies.filter((b) => b.water).map((b) => b.at + WATER_TICKS));
  const others: OtherRes[] = [];
  for (let i = 1; i < bodies.length; i++) {
    const b = bodies[i], x = b.water ? b.ox : b.x, y = b.water ? b.oy : b.y, ax = mine.x - b.ox, ay = mine.y - b.oy, mx = x - b.ox, my = y - b.oy;
    const gone = b.hit && stopped && !b.holed && !me.holed && !me.water && ax * ax + ay * ay < PLACE * PLACE && (b.water || mx * mx + my * my > 4 * BALL_R * BALL_R);
    others.push({ k: b.k, x, y, hit: b.hit, holed: b.holed, water: b.water, gone, at: b.at, path: b.path });
  }
  return { x: mine.x, y: mine.y, end, at: me.at, holed: me.holed, water: me.water, bounces: me.bounces, stopped, miss: Math.sqrt(me.miss2), path: me.path, events, others };
}

/** Chocs entre balles pendant un tick. Le point de contact est retrouvé sur le trajet : à pleine vitesse, rien n'est traversé. */
function collide(bodies: Body[], tick: number, movers: Mover[], c: Course, ev: Ev): boolean {
  const R = 2 * BALL_R; let woke = false;
  for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
    const a = bodies[i], b = bodies[j]; if ((!a.on && !b.on) || a.dead || b.dead) continue;
    const px = a.px - b.px, py = a.py - b.py, qx = a.x - b.x, qy = a.y - b.y, dx = qx - px, dy = qy - py, C = px * px + py * py - R * R; let nx = qx, ny = qy;
    if (C > 0) {
      const A = dx * dx + dy * dy, B = px * dx + py * dy; if (B >= 0) continue; const D = B * B - A * C; if (D < 0) continue; const u = (-B - Math.sqrt(D)) / A; if (u > 1) continue;
      a.x = a.px + (a.x - a.px) * u; a.y = a.py + (a.y - a.py) * u; b.x = b.px + (b.x - b.px) * u; b.y = b.py + (b.y - b.py) * u; nx = px + dx * u; ny = py + dy * u;
    }
    const d = Math.sqrt(nx * nx + ny * ny); if (d === 0) continue; nx /= d; ny /= d;
    const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (vn >= 0) continue; const J = ((1 + HIT_E) / 2) * vn;
    a.vx -= J * nx; a.vy -= J * ny; b.vx += J * nx; b.vy += J * ny; a.hits++; b.hits++; a.hit = b.hit = true;
    for (const q of [a, b]) if (!q.on) { q.on = true; q.lock = 12; q.last = surfaceAt(c, q.x, q.y); q.ghost = ghosts(movers, q.x, q.y, tick); woke = true; }
    if (vn < -6) ev?.(a, 'hit', tick, a.x, a.y, -vn);
  }
  return woke;
}

function halt(b: Body, x: number, y: number, tick: number, dead: boolean) { b.x = x; b.y = y; b.vx = b.vy = 0; b.on = false; b.dead = dead; b.at = tick; }
/** Avance une balle d'un tick. */
function step(cc: Compiled, b: Body, tick: number, movers: Mover[], ev: Ev) {
  const c = cc.c, P = b.P; let { x, y, vx, vy } = b; b.px = x; b.py = y;
  // --- Forces et surfaces
  let bx = 0, by = 0, fx = 0, fy = 0;
  const surf: Surface = surfaceAt(c, x, y);
  if (surf === 'water') { ev?.(b, 'splash', tick, x, y, 0); b.water = true; halt(b, x, y, tick, true); return; }
  if (surf !== b.last && surf !== 'grass') ev?.(b, surf, tick, x, y, Math.sqrt(vx * vx + vy * vy));
  b.last = surf;
  let boost = false;
  if (c.forces) for (const f of c.forces) if (inShape(f, x, y) && pulseOn(f.pulse, tick)) {
    if (f.k === 'belt') { bx += f.dir[0] * f.f; by += f.dir[1] * f.f; }
    else { fx += f.dir[0] * f.f; fy += f.dir[1] * f.f; if (f.k === 'boost') boost = true; }
  }
  if (boost && !b.onBoost) ev?.(b, 'boost', tick, x, y, 0);
  b.onBoost = boost;
  vx += fx * DT; vy += fy * DT;
  let sp = Math.sqrt(vx * vx + vy * vy);
  if (sp > 0) {
    const fr = FRICTION[surf as Exclude<Surface, 'water'>];
    let a = fr.a, k = fr.k;
    if (surf === 'sand' || surf === 'mud' || surf === 'snow') {
      const q = b.mods & MODS.protect ? 0 : P.resist;
      a = FRICTION.grass.a + (a - FRICTION.grass.a) * q; k = FRICTION.grass.k + (k - FRICTION.grass.k) * q;
    } else if (surf === 'ice') { a *= P.grip; k *= P.grip; }
    if (sp < 230) a *= P.brake;
    if (tick >= b.anchor) { a += 900; k += 9; if (tick === b.anchor) ev?.(b, 'anchor', tick, x, y, sp); }
    let ns = sp - (a + k * sp) * DT;
    if (ns < 0) ns = 0;
    if (ns > VCAP) ns = VCAP;
    vx *= ns / sp; vy *= ns / sp; sp = ns;
  }
  // Arrêt : immobile, et aucune force ne peut la remettre en route.
  if (sp < 5 && bx === 0 && by === 0) {
    const a = FRICTION[surf as Exclude<Surface, 'water'>].a;
    if (fx * fx + fy * fy <= a * a) { halt(b, x, y, tick, false); return; }
  }
  // --- Déplacement en sous-pas : jamais plus d'un demi-rayon à la fois, donc aucun mur traversé.
  const tx = vx + bx, ty = vy + by, tv = Math.sqrt(tx * tx + ty * ty);
  const sub = Math.max(1, Math.ceil((tv * DT) / 3.4)), h = DT / sub;
  for (let i = 0; i < sub; i++) {
    x += (vx + bx) * h; y += (vy + by) * h;
    const gx = x < 0 ? 0 : x >= W ? GX - 1 : Math.floor(x / CELL), gy = y < 0 ? 0 : y >= H ? GY - 1 : Math.floor(y / CELL);
    const cell = cc.grid[gy * GX + gx];
    for (let j = 0; j < cell.length; j++) {
      const s = cc.caps[cell[j]];
      const ex = s.bx - s.ax, ey = s.by - s.ay, l = ex * ex + ey * ey;
      let u = l ? ((x - s.ax) * ex + (y - s.ay) * ey) / l : 0;
      u = u < 0 ? 0 : u > 1 ? 1 : u;
      const dx = x - s.ax - ex * u, dy = y - s.ay - ey * u, R = s.r + BALL_R, d2 = dx * dx + dy * dy;
      if (d2 >= R * R || d2 === 0) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
      x += nx * (R - d); y += ny * (R - d);
      const vn = vx * nx + vy * ny;
      if (vn >= 0) continue;
      // Un choc violent rend un peu moins d'énergie qu'une touche légère.
      let e = s.e >= 1 ? s.e : Math.min(0.96, s.e + P.bounce + SOFT - HARD * -vn);
      if (b.strong && vn < -30) { e = 1.25; b.strong = false; }
      vx -= (1 + e) * vn * nx; vy -= (1 + e) * vn * ny;
      if (s.e < 1) { const tvn = vx * nx + vy * ny; vx = (vx - tvn * nx) * 0.975 + tvn * nx; vy = (vy - tvn * ny) * 0.975 + tvn * ny; }
      if (vn < -12) { b.bounces++; ev?.(b, s.k, tick, x, y, -vn); }
    }
    for (let j = 0; j < movers.length; j++) {
      const m = movers[j], at = tick + (i + 1) / sub, caps = moverCaps(m, at);
      let touch = false;
      for (const s of caps) {
        const ex = s.bx - s.ax, ey = s.by - s.ay, l = ex * ex + ey * ey;
        let u = l ? ((x - s.ax) * ex + (y - s.ay) * ey) / l : 0;
        u = u < 0 ? 0 : u > 1 ? 1 : u;
        const px = s.ax + ex * u, py = s.ay + ey * u, dx = x - px, dy = y - py, R = s.r + BALL_R, d2 = dx * dx + dy * dy;
        if (d2 >= R * R || d2 === 0) continue;
        touch = true;
        if (b.ghost & (1 << j)) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
        let mvx = 0, mvy = 0;
        if (m.k === 'spin') { const w = 6.283185307179586 / m.period; mvx = -(py - m.c[1]) * w; mvy = (px - m.c[0]) * w; }
        else if (m.k === 'slide') { const q = moverCaps(m, at + 0.5)[0]; mvx = (q.ax - s.ax) * 2 * HZ; mvy = (q.ay - s.ay) * 2 * HZ; }
        x += nx * (R - d); y += ny * (R - d);
        const vn = (vx - mvx) * nx + (vy - mvy) * ny;
        if (vn >= 0) continue;
        vx -= 1.75 * vn * nx; vy -= 1.75 * vn * ny;
        if (vn < -12) { b.bounces++; ev?.(b, 'mover', tick, x, y, -vn); }
      }
      if (!touch) b.ghost &= ~(1 << j);
    }
    const dx = x - cc.holeX, dy = y - cc.holeY, d2 = dx * dx + dy * dy;
    if (d2 < b.miss2) b.miss2 = d2;
    if (d2 < HOLE_R * HOLE_R) {
      const d = Math.sqrt(d2), v = Math.sqrt(vx * vx + vy * vy);
      if (v < b.cap * (1.15 - (0.55 * d) / HOLE_R)) { x = cc.holeX; y = cc.holeY; ev?.(b, 'hole', tick, x, y, v); b.holed = true; halt(b, x, y, tick, true); return; }
      // Trop rapide : le bord du trou dévie la balle.
      if (d > 0) { vx -= (dx / d) * 3600 * h; vy -= (dy / d) * 3600 * h; }
      if (!b.lip) { b.lip = true; ev?.(b, 'lip', tick, x, y, v); }
    } else b.lip = false;
  }
  if (b.lock > 0) b.lock--;
  else if (c.portals) for (const p of c.portals) {
    const r = (p.r ?? 13) - 1;
    const inside = (q: readonly number[]) => (x - q[0]) * (x - q[0]) + (y - q[1]) * (y - q[1]) < r * r;
    const from = inside(p.a) ? 1 : p.twoWay && inside(p.b) ? 2 : 0;
    if (!from) continue;
    ev?.(b, 'portal', tick, x, y, 0);
    const to = from === 1 ? p.b : p.a;
    x = to[0]; y = to[1]; b.lock = 50; b.px = x; b.py = y;
    if (p.out && from === 1) { const v = Math.max(140, Math.sqrt(vx * vx + vy * vy)); vx = p.out[0] * v; vy = p.out[1] * v; }
    ev?.(b, 'portal', tick, x, y, 0);
    break;
  }
  b.x = x; b.y = y; b.vx = vx; b.vy = vy;
  // Sécurité absolue : hors du terrain, la balle revient à son point de départ sans pénalité.
  if (!(x > -5 && y > -5 && x < W + 5 && y < H + 5)) { x = b.ox; y = b.oy; halt(b, x, y, tick, false); }
}
