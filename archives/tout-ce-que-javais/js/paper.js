// Texture de papier générée (utilisée tant que t00.papier n'est pas fournie).
export function paperTexture(w = 512, h = 512) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const img = g.createImageData(w, h);
  const d = img.data;
  const grid = (n) => { const a = new Float32Array((n + 1) * (n + 1)); for (let i = 0; i < a.length; i++) a[i] = Math.random(); return a; };
  const layers = [[8, 0.35], [32, 0.3], [128, 0.2], [512, 0.15]].map(([n, amp]) => ({ n, amp, a: grid(n) }));
  const sample = (L, x, y) => {
    const fx = (x / w) * L.n, fy = (y / h) * L.n;
    const ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
    const s = (i, j) => L.a[(j % L.n) * (L.n + 1) + (i % L.n)];
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    return (s(ix, iy) * (1 - sx) + s(ix + 1, iy) * sx) * (1 - sy) + (s(ix, iy + 1) * (1 - sx) + s(ix + 1, iy + 1) * sx) * sy;
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 0;
    for (const L of layers) v += sample(L, x, y) * L.amp;
    v += (Math.random() - 0.5) * 0.12;
    const k = (y * w + x) * 4, t = 200 + (v - 0.5) * 60;
    d[k] = t + 6; d[k + 1] = t + 2; d[k + 2] = t - 6; d[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  g.globalAlpha = 0.06;
  for (let i = 0; i < 900; i++) {
    const x = 20 + Math.random() * (w - 40), y = 20 + Math.random() * (h - 40), a = Math.random() * Math.PI, l = 4 + Math.random() * 16;
    g.strokeStyle = Math.random() < 0.5 ? '#fff' : '#3a2f2a'; g.lineWidth = 0.6;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  g.globalAlpha = 1;
  return c;
}
