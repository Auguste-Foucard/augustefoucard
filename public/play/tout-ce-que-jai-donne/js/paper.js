// Grain de papier aquarelle, généré une fois (motif raccordable).
export function paperTexture(w = 384, h = 384) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const img = g.createImageData(w, h), d = img.data;
  const grid = (n) => { const a = new Float32Array((n + 1) * (n + 1)); for (let i = 0; i < a.length; i++) a[i] = Math.random(); return a; };
  const layers = [[6, 0.4], [24, 0.3], [96, 0.2], [384, 0.1]].map(([n, amp]) => ({ n, amp, a: grid(n) }));
  const sample = (L, x, y) => {
    const fx = (x / w) * L.n, fy = (y / h) * L.n, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
    const s = (i, j) => L.a[(j % L.n) * (L.n + 1) + (i % L.n)];
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    return (s(ix, iy) * (1 - sx) + s(ix + 1, iy) * sx) * (1 - sy) + (s(ix, iy + 1) * (1 - sx) + s(ix + 1, iy + 1) * sx) * sy;
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 0; for (const L of layers) v += sample(L, x, y) * L.amp;
    v += (Math.random() - 0.5) * 0.14;
    const k = (y * w + x) * 4, t = 205 + (v - 0.5) * 70;
    d[k] = t + 5; d[k + 1] = t + 1; d[k + 2] = t - 6; d[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}
