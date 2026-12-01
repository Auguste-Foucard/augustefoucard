// Physique 2D du plan de jeu (z = 0) : disques avec masse, inertie et frottement de roulement ; segments statiques
// épais (sol, murs, plafond visible, plateaux des machines, tapis roulant avec vitesse de surface).
// Sous 2 m/s, plus de rebond : les objets se posent au lieu de sautiller. Toute valeur invalide est réparée.
export class Body {
  constructor(o = {}) {
    Object.assign(this, { x: 0, y: 1, vx: 0, vy: 0, r: 0.3, m: 1, bounce: 0.35, friction: 0.6, drag: 0.06, roll: 0.2, angle: 0, av: 0, grav: 1, maxV: 32,
      held: false, holdK: 22, tx: 0, ty: 0, locked: false, ghost: false, kind: 'prop', ground: false, groundT: 0, safeX: 0, safeY: 1 }, o);
  }
  get speed() { return Math.hypot(this.vx, this.vy); }
}

export class Physics {
  constructor() { this.bodies = []; this.segs = []; this.g = -20; this.onImpact = null; }
  add(b) { this.bodies.push(b); return b; }
  remove(b) { this.bodies = this.bodies.filter((x) => x !== b); }
  seg(ax, ay, bx, by, o = {}) { const s = { ax, ay, bx, by, r: 0, bounce: 1, friction: 1, surf: 0, kind: 'wall', on: true, ...o }; this.segs.push(s); return s; }
  removeSeg(s) { this.segs = this.segs.filter((x) => x !== s); }
  step(dt) { const n = dt > 0.022 ? 4 : 3; for (let i = 0; i < n; i++) this.sub(dt / n); }

  sub(h) {
    const B = this.bodies;
    for (const b of B) {
      if (b.locked) { b.ground = false; continue; } b.ground = false;
      if (b.held) { const k = b.holdK; const f = Math.min(1, h * 14); b.vx += ((b.tx - b.x) * k - b.vx) * f; b.vy += ((b.ty - b.y) * k - b.vy) * f; }
      else { b.vy += this.g * b.grav * h; const d = Math.max(0, 1 - b.drag * h); b.vx *= d; b.vy *= d; }
      const sp = Math.hypot(b.vx, b.vy); if (sp > b.maxV) { b.vx *= b.maxV / sp; b.vy *= b.maxV / sp; }
      b.x += b.vx * h; b.y += b.vy * h; b.angle += b.av * h; b.av *= Math.max(0, 1 - 0.8 * h);
    }
    // Disques contre segments
    for (const b of B) {
      if (b.locked) continue;
      for (const s of this.segs) {
        if (!s.on) continue; const ex = s.bx - s.ax, ey = s.by - s.ay; const L2 = ex * ex + ey * ey || 1e-9; let t = ((b.x - s.ax) * ex + (b.y - s.ay) * ey) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const px = s.ax + ex * t, py = s.ay + ey * t; let nx = b.x - px, ny = b.y - py; const d = Math.hypot(nx, ny); const R = b.r + s.r; if (d >= R || d < 1e-9) continue;
        nx /= d; ny /= d; b.x += nx * (R - d); b.y += ny * (R - d); if (b.ghost && s.kind !== 'wall' && s.kind !== 'floor' && s.kind !== 'ceil') continue;
        const vn = b.vx * nx + b.vy * ny; if (ny > 0.55) b.ground = true;
        if (vn < 0) {
          const e = -vn < 2 ? 0 : b.bounce * s.bounce; b.vx -= nx * vn * (1 + e); b.vy -= ny * vn * (1 + e);
          // Frottement, roulement, entraînement par le tapis roulant (vitesse de surface)
          const tx = -ny, ty = nx; const sv = ny > 0.55 ? (b.walk || 0) + s.surf : 0; const vt = (b.vx - sv) * tx + b.vy * ty; const fr = Math.min(1, b.friction * s.friction * 0.45 + (ny > 0.55 ? b.roll * h * 6 : 0));
          b.vx -= tx * vt * fr; b.vy -= ty * vt * fr; if (!b.walk) b.av = b.av * 0.6 + (-(b.vx - sv) / Math.max(0.05, b.r)) * 0.4;
          if (-vn > 1.4) this.onImpact?.(b, null, -vn, px + nx * s.r, py + ny * s.r, nx, ny, s);
        } else if (ny > 0.55 && s.surf) b.vx += (s.surf - b.vx) * Math.min(1, h * 6);
      }
    }
    // Disques entre eux (masses réelles)
    for (let i = 0; i < B.length; i++) {
      const a = B[i]; if (a.locked || a.ghost) continue;
      for (let j = i + 1; j < B.length; j++) {
        const c = B[j]; if (c.locked || c.ghost) continue; let nx = c.x - a.x, ny = c.y - a.y; const d = Math.hypot(nx, ny); const R = a.r + c.r; if (d >= R || d < 1e-9) continue;
        nx /= d; ny /= d; const ia = a.held ? 0 : 1 / a.m, ic = c.held ? 0 : 1 / c.m; const it = ia + ic; if (!it) continue; const pen = R - d;
        a.x -= nx * pen * (ia / it); a.y -= ny * pen * (ia / it); c.x += nx * pen * (ic / it); c.y += ny * pen * (ic / it);
        const rv = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny; if (rv >= 0) continue; const e = -rv < 2 ? 0 : Math.min(a.bounce, c.bounce); const jn = (-(1 + e) * rv) / it;
        a.vx -= jn * ia * nx; a.vy -= jn * ia * ny; c.vx += jn * ic * nx; c.vy += jn * ic * ny; if (-rv > 1.4) this.onImpact?.(a, c, -rv, a.x + nx * a.r, a.y + ny * a.r, nx, ny, null);
      }
    }
    for (const b of B) {
      if (b.locked) continue;
      if (b.ground) { b.groundT += h; if (!b.held && !b.walk && Math.abs(b.vx) < 0.25 && Math.abs(b.vy) < 0.5) { b.vx *= 0.6; b.av *= 0.6; } } else b.groundT = 0;
      if (!Number.isFinite(b.x + b.y + b.vx + b.vy + b.angle + b.av)) { b.x = b.safeX; b.y = b.safeY; b.vx = b.vy = b.av = 0; b.angle = 0; } else if (b.ground) { b.safeX = b.x; b.safeY = b.y; }
    }
  }
  /** Corps le plus proche d'un point (pour attraper du doigt). */
  pick(x, y, pad, filter) { let best = null, bd = 1e9; for (const b of this.bodies) { if (filter && !filter(b)) continue; const d = Math.hypot(b.x - x, b.y - y) - b.r; if (d < pad && d < bd) { bd = d; best = b; } } return best; }
}
