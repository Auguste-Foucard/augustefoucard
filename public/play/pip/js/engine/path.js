// Chemin à coins arrondis, échantillonné à pas constant pour des lectures en O(1).
const STEP = 2;

export function buildPath(points, radius = 30) {
  const dense = [points[0]];
  const push = (x, y) => dense.push([x, y]);
  for (let i = 1; i < points.length - 1; i++) {
    const [ax, ay] = points[i - 1], [bx, by] = points[i], [cx, cy] = points[i + 1];
    const la = Math.hypot(ax - bx, ay - by), lc = Math.hypot(cx - bx, cy - by);
    const r = Math.min(radius, la / 2, lc / 2);
    const s = [bx + ((ax - bx) / la) * r, by + ((ay - by) / la) * r];
    const e = [bx + ((cx - bx) / lc) * r, by + ((cy - by) / lc) * r];
    push(...s);
    for (let k = 1; k <= 12; k++) {
      const t = k / 12, u = 1 - t;
      push(u * u * s[0] + 2 * u * t * bx + t * t * e[0], u * u * s[1] + 2 * u * t * by + t * t * e[1]);
    }
  }
  push(...points[points.length - 1]);

  const xs = [], ys = [];
  let carry = 0;
  for (let i = 1; i < dense.length; i++) {
    const [x0, y0] = dense[i - 1], [x1, y1] = dense[i];
    const l = Math.hypot(x1 - x0, y1 - y0);
    let d = carry;
    for (; d < l; d += STEP) { xs.push(x0 + ((x1 - x0) * d) / l); ys.push(y0 + ((y1 - y0) * d) / l); }
    carry = d - l;
  }
  const length = (xs.length - 1) * STEP;
  return {
    length, xs, ys, dense,
    at(dist, lat = 0, out = {}) {
      const f = Math.max(0, Math.min(length - 0.001, dist)) / STEP;
      const i = Math.floor(f), t = f - i;
      const dx = xs[i + 1] - xs[i], dy = ys[i + 1] - ys[i];
      const l = Math.hypot(dx, dy) || 1;
      out.x = xs[i] + dx * t - (dy / l) * lat;
      out.y = ys[i] + dy * t + (dx / l) * lat;
      out.angle = Math.atan2(dy, dx);
      return out;
    },
  };
}
