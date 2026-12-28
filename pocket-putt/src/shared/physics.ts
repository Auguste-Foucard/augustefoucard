/**
 * Physique déterministe, partagée par le client, le serveur et les bots.
 *
 * Règles à respecter pour que tous les appareils calculent EXACTEMENT la même trajectoire :
 *  - pas fixe (120 Hz), aucun lien avec le framerate ;
 *  - uniquement + - * / et Math.sqrt/floor/abs/min/max (identiques sur tous les moteurs JS).
 *    Math.sin, Math.cos, Math.pow ou Math.hypot sont interdits ici.
 *  - les balles ne se percutent pas entre elles : chaque tir est donc indépendant et entièrement calculable au départ.
 */
import { inShape, W, H, type Course, type Mover, type Surface } from './course.ts';

export const HZ = 120;
export const DT = 1 / HZ;
export const BALL_R = 7;
export const HOLE_R = 12;
export const MAX_TICKS = HZ * 12;
export const WATER_TICKS = 150;
const CELL = 30, GX = Math.ceil(W / CELL), GY = Math.ceil(H / CELL);
const VCAP = 1250;

export const FRICTION: Record<Exclude<Surface, 'water'>, { a: number; k: number }> = {
  grass: { a: 72, k: 0.92 }, sand: { a: 330, k: 3.4 }, ice: { a: 15, k: 0.2 }, mud: { a: 120, k: 2.5 }, snow: { a: 230, k: 2.9 },
};
export const BOUNCE = { wood: 0.8, rubber: 1.14, stone: 0.62, candy: 0.93 };

/** Caractéristiques effectives d'une balle pendant une manche. */
export interface Params { vmax: number; brake: number; bounce: number; resist: number; capture: number; grip: number; aim: number }
export const MODS = { boost: 1, protect: 2, bounce: 4, assist: 8, shield: 16 } as const;
/** dx, dy : entiers, norme ≤ 1000 (= pleine puissance). */
export interface Shot { tick: number; dx: number; dy: number; mods: number; anchor?: number }
export type EvKind = 'wall' | 'rubber' | 'stone' | 'candy' | 'mover' | 'sand' | 'mud' | 'snow' | 'ice' | 'splash' | 'boost' | 'jump' | 'land' | 'portal' | 'lip' | 'hole' | 'anchor';
export interface SimEvent { k: EvKind; t: number; x: number; y: number; v: number }
export interface SimResult {
  x: number; y: number; /** tick auquel la balle peut rejouer (ou est entrée) */ end: number;
  holed: boolean; water: boolean; bounces: number; stopped: boolean;
  /** plus petite distance au trou pendant le tir : information pure, sans effet sur la trajectoire */ miss: number;
  path: number[]; air: number[]; events: SimEvent[];
}

interface Cap { ax: number; ay: number; bx: number; by: number; r: number; e: number; low: boolean; k: EvKind }
export interface Compiled { c: Course; caps: Cap[]; grid: Int16Array[]; holeX: number; holeY: number }

const cache = new WeakMap<Course, Compiled>();
export function compile(c: Course): Compiled {
  const hit = cache.get(c);
  if (hit) return hit;
  const caps: Cap[] = [];
  const add = (a: readonly number[], b: readonly number[], r: number, m: keyof typeof BOUNCE, low = false) =>
    caps.push({ ax: a[0], ay: a[1], bx: b[0], by: b[1], r, e: BOUNCE[m], low, k: m === 'wood' ? 'wall' : m });
  c.outline.forEach((p, i) => add(p, c.outline[(i + 1) % c.outline.length], 0, c.edge ?? 'wood'));
  c.solids?.forEach((s) => s.p.forEach((p, i) => add(p, s.p[(i + 1) % s.p.length], 0, s.m ?? 'wood')));
  c.bars?.forEach((b) => add(b.a, b.b, b.r ?? 5, b.m ?? 'wood', b.low));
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

export interface SimOpts { record?: boolean; maxTicks?: number; maxBounces?: number }

/** Calcule un tir complet, du départ à l'arrêt. */
export function simulate(cc: Compiled, sx: number, sy: number, shot: Shot, P: Params, o: SimOpts = {}): SimResult {
  const c = cc.c, rec = !!o.record, lim = o.maxTicks ?? MAX_TICKS, mods = shot.mods | 0;
  const vm = (P.vmax * (mods & MODS.boost ? 1.25 : 1)) / 1000;
  let x = sx, y = sy, vx = shot.dx * vm, vy = shot.dy * vm;
  let miss2 = 1e9, bounces = 0, air = 0, tpLock = 0, strong = !!(mods & MODS.bounce), onBoost = false, lip = false, last: Surface = surfaceAt(c, x, y);
  const path: number[] = rec ? [x, y] : [], airs: number[] = rec ? [0] : [], events: SimEvent[] = [];
  const movers = mods & MODS.shield ? [] : c.movers ?? [];
  const ev = (k: EvKind, t: number, v: number) => { if (rec) events.push({ k, t, x, y, v }); };
  const res = (end: number, holed: boolean, water: boolean, stopped = true): SimResult =>
    ({ x: water ? sx : x, y: water ? sy : y, end, holed, water, bounces, stopped, miss: Math.sqrt(miss2), path, air: airs, events });
  const capV = P.capture * (mods & MODS.assist ? 1.55 : 1);
  // Une balle immobile n'est jamais bousculée : un obstacle qui la recouvre au départ est ignoré tant qu'il la touche.
  let ghost = 0;
  movers.forEach((m, i) => { for (const k of moverCaps(m, shot.tick)) if (segDist2(x, y, k) < (k.r + BALL_R) * (k.r + BALL_R)) ghost |= 1 << i; });

  for (let n = 0; n < lim; n++) {
    const tick = shot.tick + n;
    // --- Forces et surfaces
    const flying = air > 0;
    let bx = 0, by = 0, fx = 0, fy = 0, surf: Surface = 'grass';
    if (!flying) {
      surf = surfaceAt(c, x, y);
      if (surf === 'water') { ev('splash', tick, 0); return res(tick + WATER_TICKS, false, true); }
      if (surf !== last && surf !== 'grass') ev(surf, tick, Math.sqrt(vx * vx + vy * vy));
      last = surf;
      let boost = false;
      if (c.forces) for (const f of c.forces) if (inShape(f, x, y) && pulseOn(f.pulse, tick)) {
        if (f.k === 'belt') { bx += f.dir[0] * f.f; by += f.dir[1] * f.f; }
        else { fx += f.dir[0] * f.f; fy += f.dir[1] * f.f; if (f.k === 'boost') boost = true; }
      }
      if (boost && !onBoost) ev('boost', tick, 0);
      onBoost = boost;
    }
    vx += fx * DT; vy += fy * DT;
    let sp = Math.sqrt(vx * vx + vy * vy);
    if (!flying && sp > 0) {
      const fr = FRICTION[surf as Exclude<Surface, 'water'>];
      let a = fr.a, k = fr.k;
      if (surf === 'sand' || surf === 'mud' || surf === 'snow') {
        const q = mods & MODS.protect ? 0 : P.resist;
        a = FRICTION.grass.a + (a - FRICTION.grass.a) * q; k = FRICTION.grass.k + (k - FRICTION.grass.k) * q;
      } else if (surf === 'ice') { a *= P.grip; k *= P.grip; }
      if (sp < 230) a *= P.brake;
      if (shot.anchor !== undefined && tick >= shot.anchor) { a += 900; k += 9; if (tick === shot.anchor) ev('anchor', tick, sp); }
      let ns = sp - (a + k * sp) * DT;
      if (ns < 0) ns = 0;
      if (ns > VCAP) ns = VCAP;
      vx *= ns / sp; vy *= ns / sp; sp = ns;
    }
    // Arrêt : immobile, posée, et aucune force ne peut la remettre en route.
    if (!flying && sp < 5 && bx === 0 && by === 0) {
      const a = FRICTION[surf as Exclude<Surface, 'water'>].a;
      if (fx * fx + fy * fy <= a * a) return res(tick, false, false);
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
        if (s.low && air > 0) continue;
        const ex = s.bx - s.ax, ey = s.by - s.ay, l = ex * ex + ey * ey;
        let u = l ? ((x - s.ax) * ex + (y - s.ay) * ey) / l : 0;
        u = u < 0 ? 0 : u > 1 ? 1 : u;
        const dx = x - s.ax - ex * u, dy = y - s.ay - ey * u, R = s.r + BALL_R, d2 = dx * dx + dy * dy;
        if (d2 >= R * R || d2 === 0) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
        x += nx * (R - d); y += ny * (R - d);
        const vn = vx * nx + vy * ny;
        if (vn >= 0) continue;
        let e = s.e >= 1 ? s.e : Math.min(0.96, s.e + P.bounce);
        if (strong && vn < -30) { e = 1.25; strong = false; }
        vx -= (1 + e) * vn * nx; vy -= (1 + e) * vn * ny;
        if (s.e < 1) { const tvn = vx * nx + vy * ny; vx = (vx - tvn * nx) * 0.985 + tvn * nx; vy = (vy - tvn * ny) * 0.985 + tvn * ny; }
        if (vn < -12) { bounces++; ev(s.k, tick, -vn); }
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
          if (ghost & (1 << j) || air > 0) continue;
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
          let mvx = 0, mvy = 0;
          if (m.k === 'spin') { const w = 6.283185307179586 / m.period; mvx = -(py - m.c[1]) * w; mvy = (px - m.c[0]) * w; }
          else if (m.k === 'slide') { const q = moverCaps(m, at + 0.5)[0]; mvx = (q.ax - s.ax) * 2 * HZ; mvy = (q.ay - s.ay) * 2 * HZ; }
          x += nx * (R - d); y += ny * (R - d);
          const vn = (vx - mvx) * nx + (vy - mvy) * ny;
          if (vn >= 0) continue;
          vx -= 1.75 * vn * nx; vy -= 1.75 * vn * ny;
          if (vn < -12) { bounces++; ev('mover', tick, -vn); }
        }
        if (!touch) ghost &= ~(1 << j);
      }
      if (air === 0) {
        const dx = x - cc.holeX, dy = y - cc.holeY, d2 = dx * dx + dy * dy;
        if (d2 < miss2) miss2 = d2;
        if (d2 < HOLE_R * HOLE_R) {
          const d = Math.sqrt(d2), v = Math.sqrt(vx * vx + vy * vy);
          if (v < capV * (1.15 - (0.55 * d) / HOLE_R)) {
            x = cc.holeX; y = cc.holeY;
            if (rec) { path.push(x, y); airs.push(0); }
            ev('hole', tick, v);
            return res(tick, true, false);
          }
          // Trop rapide : le bord du trou dévie la balle.
          if (d > 0) { vx -= (dx / d) * 3600 * h; vy -= (dy / d) * 3600 * h; }
          if (!lip) { lip = true; ev('lip', tick, v); }
        } else lip = false;
      }
    }
    if (air > 0) { if (--air === 0) ev('land', tick, sp); }
    else {
      if (c.ramps) for (const r of c.ramps) if (inShape(r, x, y)) {
        const v = vx * r.dir[0] + vy * r.dir[1];
        if (v > 230) { air = Math.floor(v * 0.056); ev('jump', tick, v); break; }
      }
      if (tpLock > 0) tpLock--;
      else if (c.portals) for (const p of c.portals) {
        const r = (p.r ?? 13) - 1;
        const hit = (q: readonly number[]) => (x - q[0]) * (x - q[0]) + (y - q[1]) * (y - q[1]) < r * r;
        const from = hit(p.a) ? 1 : p.twoWay && hit(p.b) ? 2 : 0;
        if (!from) continue;
        ev('portal', tick, 0);
        const to = from === 1 ? p.b : p.a;
        x = to[0]; y = to[1]; tpLock = 50;
        if (p.out && from === 1) { const v = Math.max(140, Math.sqrt(vx * vx + vy * vy)); vx = p.out[0] * v; vy = p.out[1] * v; }
        ev('portal', tick, 0);
        break;
      }
    }
    if (rec) { path.push(x, y); airs.push(air); }
    // Sécurité absolue : hors du terrain, la balle revient à son point de départ sans pénalité.
    if (!(x > -5 && y > -5 && x < W + 5 && y < H + 5)) { x = sx; y = sy; return res(tick, false, false); }
    if (o.maxBounces !== undefined && bounces > o.maxBounces) return res(tick, false, false, false);
  }
  return res(shot.tick + lim, false, false, lim === MAX_TICKS);
}
