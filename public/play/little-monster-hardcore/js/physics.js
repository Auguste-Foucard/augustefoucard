// Physique 2D (plan de jeu vertical) : cercles dynamiques, segments statiques, gravité, inertie,
// rebonds, frottements, roulement. Les chocs sont remontés au jeu (sons, points, effets, transformation).
export class Body {
  constructor(o = {}) {
    Object.assign(this, { x: 0, y: 0, vx: 0, vy: 0, r: 0.3, m: 1, bounce: 0.5, friction: 0.35, angle: 0, av: 0, grav: 1, drag: 0.05, held: false, tx: 0, ty: 0, kind: 'prop', ground: false, groundT: 0, upright: 0, maxV: 42 }, o);
  }
  get speed() { return Math.hypot(this.vx, this.vy); }
}

export class Physics {
  constructor() { this.bodies = []; this.segs = []; this.g = -22; this.forces = []; this.onImpact = null; this.onSeg = null; }
  add(b) { this.bodies.push(b); return b; }
  remove(b) { this.bodies = this.bodies.filter((x) => x !== b); }
  seg(ax, ay, bx, by, o = {}) { const s = { ax, ay, bx, by, bounce: 1, friction: 1, kind: 'wall', ...o }; this.segs.push(s); return s; }
  clearSegs(kind) { this.segs = kind ? this.segs.filter((s) => s.kind !== kind && s.group !== kind) : []; }
  step(dt) { const n = dt > 0.02 ? 3 : 2; for (let i = 0; i < n; i++) this.sub(dt / n); }

  sub(h) {
    for (const b of this.bodies) {
      b.ground = false;
      if (b.held) { // tenu par le doigt : ressort vers le doigt (inertie conservée au lâcher)
        const k = b.holdK || 22; b.vx += ((b.tx - b.x) * k - b.vx) * Math.min(1, h * 14); b.vy += ((b.ty - b.y) * k - b.vy) * Math.min(1, h * 14);
      } else {
        b.vy += this.g * b.grav * h;
        for (const f of this.forces) f(b, h);
        const d = Math.max(0, 1 - b.drag * h); b.vx *= d; b.vy *= d;
      }
      const sp = Math.hypot(b.vx, b.vy); if (sp > b.maxV) { b.vx *= b.maxV / sp; b.vy *= b.maxV / sp; }
      b.x += b.vx * h; b.y += b.vy * h; b.angle += b.av * h; b.av *= Math.max(0, 1 - 0.8 * h);
    }
    // Corps contre segments
    for (const b of this.bodies) for (const s of this.segs) {
      const ex = s.bx - s.ax, ey = s.by - s.ay; const L2 = ex * ex + ey * ey || 1; let t = ((b.x - s.ax) * ex + (b.y - s.ay) * ey) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = s.ax + ex * t, py = s.ay + ey * t; let nx = b.x - px, ny = b.y - py; const d = Math.hypot(nx, ny); if (d >= b.r || d === 0) continue;
      nx /= d; ny /= d; b.x += nx * (b.r - d); b.y += ny * (b.r - d);
      if (s.sensor) { this.onSeg?.(b, s); continue; }
      const vn = b.vx * nx + b.vy * ny; if (ny > 0.55) { b.ground = true; }
      if (vn < 0) {
        const e = s.kind === 'tramp' ? s.bounce : b.bounce * s.bounce; let out = -vn * e; if (s.kind === 'tramp') out = Math.max(out, s.minOut || 13);
        b.vx -= nx * vn; b.vy -= ny * vn; b.vx += nx * out; b.vy += ny * out;
        const tx = -ny, ty = nx; const vt = (b.vx - (ny > 0.55 ? b.walk || 0 : 0)) * tx + b.vy * ty; const fr = Math.min(1, b.friction * s.friction * (Math.abs(vn) > 2 ? 0.6 : 1) * 0.5);
        b.vx -= tx * vt * fr; b.vy -= ty * vt * fr; if (!b.walk) b.av = b.av * 0.5 + (-vt / b.r) * 0.5;
        if (-vn > 1.2) this.onImpact?.(b, null, -vn, px, py, nx, ny, s);
      }
    }
    // Corps contre corps
    const B = this.bodies;
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i], c = B[j]; if (a.ghost || c.ghost) continue; let nx = c.x - a.x, ny = c.y - a.y; const d = Math.hypot(nx, ny); const R = a.r + c.r; if (d >= R || d === 0) continue;
      nx /= d; ny /= d; const ia = a.held ? 0 : 1 / a.m, ic = c.held ? 0 : 1 / c.m; const it = ia + ic; if (!it) continue;
      const pen = R - d; a.x -= nx * pen * (ia / it); a.y -= ny * pen * (ia / it); c.x += nx * pen * (ic / it); c.y += ny * pen * (ic / it);
      const rv = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny; if (rv >= 0) continue;
      const e = Math.min(a.bounce, c.bounce); const jn = (-(1 + e) * rv) / it;
      a.vx -= jn * ia * nx; a.vy -= jn * ia * ny; c.vx += jn * ic * nx; c.vy += jn * ic * ny;
      if (-rv > 1.5) this.onImpact?.(a, c, -rv, a.x + nx * a.r, a.y + ny * a.r, nx, ny, null);
    }
    for (const b of this.bodies) { if (b.ground) b.groundT += h; else b.groundT = 0; }
  }
  /** Corps le plus proche d'un point (pour attraper du doigt, avec une marge tactile). */
  pick(x, y, pad = 0.35, filter) { let best = null, bd = 1e9; for (const b of this.bodies) { if (filter && !filter(b)) continue; const d = Math.hypot(b.x - x, b.y - y) - b.r; if (d < pad && d < bd) { bd = d; best = b; } } return best; }
}
