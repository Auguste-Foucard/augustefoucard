// Physique 2D du plan de jeu : cercles avec masse et inertie, segments statiques (sol, murs, tapis roulants),
// liaisons (articulations du mannequin, corde du sac de frappe, chaîne de la boule de démolition).
// Rebonds sobres : sous 2,5 m/s il n'y a plus de rebond, les objets se posent.
export class Body {
  constructor(o = {}) {
    Object.assign(this, { x: 0, y: 0, vx: 0, vy: 0, r: 0.3, m: 1, bounce: 0.35, friction: 0.5, angle: 0, av: 0, grav: 1, drag: 0.08, held: false, tx: 0, ty: 0, kind: 'prop', ground: false, groundT: 0, maxV: 40 }, o);
  }
  get speed() { return Math.hypot(this.vx, this.vy); }
}
/** Point fixe (accroche au plafond, potence). */
export const anchor = (x, y) => ({ x, y, vx: 0, vy: 0, m: Infinity, fixed: true });

export class Physics {
  constructor() { this.bodies = []; this.segs = []; this.joints = []; this.g = -22; this.forces = []; this.onImpact = null; }
  add(b) { this.bodies.push(b); return b; }
  remove(b) { this.bodies = this.bodies.filter((x) => x !== b); this.joints = this.joints.filter((j) => j.a !== b && j.b !== b); }
  seg(ax, ay, bx, by, o = {}) { const s = { ax, ay, bx, by, bounce: 1, friction: 1, kind: 'wall', ...o }; this.segs.push(s); return s; }
  clearSegs(kind) { this.segs = kind ? this.segs.filter((s) => s.kind !== kind && s.group !== kind) : []; }
  /** Liaison de longueur fixe (rigide) ou corde (rope : ne se comprime pas). */
  joint(a, b, len, o = {}) { const j = { a, b, len, k: 1, damp: 0.25, rope: false, broken: false, ...o }; this.joints.push(j); return j; }
  clearJoints(tag) { this.joints = this.joints.filter((j) => j.tag !== tag); }
  step(dt) { const n = dt > 0.02 ? 4 : 3; for (let i = 0; i < n; i++) this.sub(dt / n); }
  inv(b) { return b.fixed || b.held ? 0 : 1 / b.m; }

  sub(h) {
    for (const b of this.bodies) {
      b.ground = false;
      if (b.held) { const k = b.holdK || 22; b.vx += ((b.tx - b.x) * k - b.vx) * Math.min(1, h * 14); b.vy += ((b.ty - b.y) * k - b.vy) * Math.min(1, h * 14); }
      else { b.vy += this.g * b.grav * h; for (const f of this.forces) f(b, h); const d = Math.max(0, 1 - b.drag * h); b.vx *= d; b.vy *= d; }
      const sp = Math.hypot(b.vx, b.vy); if (sp > b.maxV) { b.vx *= b.maxV / sp; b.vy *= b.maxV / sp; }
      b.x += b.vx * h; b.y += b.vy * h; b.angle += b.av * h; b.av *= Math.max(0, 1 - 1.2 * h);
    }
    // Liaisons (deux passes pour la rigidité)
    for (let it = 0; it < 2; it++) for (const j of this.joints) {
      if (j.broken) continue; const a = j.a, b = j.b; let dx = b.x - a.x, dy = b.y - a.y; const d = Math.hypot(dx, dy) || 1e-6; const err = d - j.len; if (j.rope && err < 0) continue;
      const wa = this.inv(a), wb = this.inv(b), w = wa + wb; if (!w) continue; const nx = dx / d, ny = dy / d; const c = (err / w) * j.k;
      a.x += nx * c * wa; a.y += ny * c * wa; b.x -= nx * c * wb; b.y -= ny * c * wb;
      if (it === 0) { const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; const imp = (rv / w) * (j.soft ? j.damp : 1); /* liaison rigide : on annule la vitesse le long de la liaison (pendule sans perte) */ a.vx += nx * imp * wa; a.vy += ny * imp * wa; b.vx -= nx * imp * wb; b.vy -= ny * imp * wb; }
    }
    // Corps contre segments
    for (const b of this.bodies) for (const s of this.segs) {
      const ex = s.bx - s.ax, ey = s.by - s.ay; const L2 = ex * ex + ey * ey || 1; let t = ((b.x - s.ax) * ex + (b.y - s.ay) * ey) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = s.ax + ex * t, py = s.ay + ey * t; let nx = b.x - px, ny = b.y - py; const d = Math.hypot(nx, ny); const R = b.r + (s.r || 0); if (d >= R || d === 0) continue;
      nx /= d; ny /= d; b.x += nx * (R - d); b.y += ny * (R - d);
      if (s.sensor) continue;
      const vn = b.vx * nx + b.vy * ny; if (ny > 0.55) b.ground = true;
      if (vn < 0) {
        const e = -vn < 2.5 ? 0 : b.bounce * s.bounce; const out = -vn * e;
        b.vx -= nx * vn; b.vy -= ny * vn; b.vx += nx * out; b.vy += ny * out;
        // Frottement (et entraînement par les tapis roulants : s.surf = vitesse de surface)
        const tx = -ny, ty = nx; const sv = ny > 0.55 ? (b.walk || 0) + (s.surf || 0) : 0; const vt = (b.vx - sv) * tx + b.vy * ty; const fr = Math.min(1, b.friction * s.friction * 0.5);
        b.vx -= tx * vt * fr; b.vy -= ty * vt * fr; if (!b.walk && !s.surf) b.av = b.av * 0.5 + (-vt / b.r) * 0.5;
        if (-vn > 1.2) this.onImpact?.(b, null, -vn, px + nx * (s.r || 0), py + ny * (s.r || 0), nx, ny, s);
      }
    }
    // Corps contre corps (masses réelles : un objet lourd pousse un objet léger)
    const B = this.bodies;
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i], c = B[j]; if (a.ghost || c.ghost || (a.group && a.group === c.group)) continue; let nx = c.x - a.x, ny = c.y - a.y; const d = Math.hypot(nx, ny); const R = a.r + c.r; if (d >= R || d === 0) continue;
      nx /= d; ny /= d; const ia = this.inv(a), ic = this.inv(c); const it = ia + ic; if (!it) continue;
      const pen = R - d; a.x -= nx * pen * (ia / it); a.y -= ny * pen * (ia / it); c.x += nx * pen * (ic / it); c.y += ny * pen * (ic / it);
      const rv = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny; if (rv >= 0) continue;
      const e = -rv < 2.5 ? 0 : Math.min(a.bounce, c.bounce); const jn = (-(1 + e) * rv) / it;
      a.vx -= jn * ia * nx; a.vy -= jn * ia * ny; c.vx += jn * ic * nx; c.vy += jn * ic * ny;
      if (-rv > 1.5) this.onImpact?.(a, c, -rv, a.x + nx * a.r, a.y + ny * a.r, nx, ny, null, jn);
    }
    for (const b of this.bodies) {
      if (b.ground) { b.groundT += h; if (!b.held && !b.walk && Math.abs(b.vx) < 0.3 && Math.abs(b.vy) < 0.6) { b.vx *= 0.5; b.av *= 0.5; } } else b.groundT = 0;
      if (!Number.isFinite(b.x + b.y + b.vx + b.vy + b.angle + b.av)) { b.x = b.safeX ?? 0; b.y = b.safeY ?? 2; b.vx = b.vy = b.av = 0; b.angle = 0; b.reset = true; } else if (b.ground) { b.safeX = b.x; b.safeY = b.y; }
    }
  }
  pick(x, y, pad = 0.35, filter) { let best = null, bd = 1e9; for (const b of this.bodies) { if (filter && !filter(b)) continue; const d = Math.hypot(b.x - x, b.y - y) - b.r; if (d < pad && d < bd) { bd = d; best = b; } } return best; }
}
