// TOUT CE QUE J'AVAIS — atelier : les dessins sont écrits en SVG (traits de crayon, lavis d'aquarelle),
// puis « cuits » une seule fois en images. Le jeu ne fait ensuite que les composer, les éclairer
// et les animer : fluide sur iPhone, et chaque illustration peut être remplacée par une peinture (PNG).

export const DEFS = `
<filter id="wc" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="3" seed="7" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feMorphology in="d" operator="erode" radius="2.2" result="er"/>
  <feComposite in="d" in2="er" operator="out" result="edge"/>
  <feColorMatrix in="edge" type="matrix" values="0.55 0 0 0 0  0 0.5 0 0 0  0 0 0.58 0 0  0 0 0 0.55 0" result="edgeDark"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="3" result="g"/>
  <feColorMatrix in="g" type="matrix" values="0 0 0 0 0.86  0 0 0 0 0.85  0 0 0 0 0.87  0.35 0.35 0 0 0.65" result="gr"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.008" numOctaves="2" seed="11" result="bl"/>
  <feColorMatrix in="bl" type="matrix" values="0 0 0 0 1  0 0 0 0 0.97  0 0 0 0 0.95  0 0 0 0.7 0.55" result="blot"/>
  <feBlend in="d" in2="gr" mode="multiply" result="m1"/>
  <feBlend in="m1" in2="blot" mode="multiply" result="m2"/>
  <feComposite in="m2" in2="d" operator="in" result="m3"/>
  <feMerge><feMergeNode in="m3"/><feMergeNode in="edgeDark"/></feMerge>
</filter>
<filter id="wcs" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="4" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="9" result="g"/>
  <feColorMatrix in="g" type="matrix" values="0 0 0 0 0.9  0 0 0 0 0.89  0 0 0 0 0.9  0.3 0.3 0 0 0.7" result="gr"/>
  <feBlend in="d" in2="gr" mode="multiply" result="m"/>
  <feComposite in="m" in2="d" operator="in"/>
</filter>
<filter id="pencil" x="-5%" y="-5%" width="110%" height="110%">
  <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="5" result="t"/>
  <feDisplacementMap in="SourceGraphic" in2="t" scale="1.8" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="2" result="gr"/>
  <feColorMatrix in="gr" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.45" result="ga"/>
  <feComposite in="d" in2="ga" operator="in"/>
</filter>
<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
`;

// Cuisson d'un dessin SVG en image (canvas).
export function bake(body, w, h, scale = 1, { blur = 0, defs = '', box = null } = {}) {
  const vb = box ? box.join(' ') : `0 0 ${w} ${h}`;
  if (box) { w = box[2]; h = box[3]; }
  const W = Math.ceil(w * scale), H = Math.ceil(h * scale);
  const blurDef = blur ? `<filter id="dof" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="${blur}"/></filter>` : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${vb}">
<defs>${DEFS}${defs}${blurDef}</defs><g ${blur ? 'filter="url(#dof)"' : ''}>${body}</g></svg>`;
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      c.getContext('2d').drawImage(img, 0, 0, W, H);
      c.logical = { w, h, box };
      res(c);
    };
    img.onerror = (e) => rej(new Error('bake failed'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}

// Papier aquarelle : grain, fibres et vergeures, généré une fois.
export function paperTexture(w = 1024, h = 1024) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const img = g.createImageData(w, h);
  const d = img.data;
  // bruit de valeur à plusieurs échelles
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
    const k = (y * w + x) * 4;
    const t = 200 + (v - 0.5) * 60;
    d[k] = t + 6; d[k + 1] = t + 2; d[k + 2] = t - 6; d[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // fibres
  g.globalAlpha = 0.06;
  for (let i = 0; i < 900; i++) {
    const x = 20 + Math.random() * (w - 40), y = 20 + Math.random() * (h - 40), a = Math.random() * Math.PI, l = 4 + Math.random() * 16;
    g.strokeStyle = Math.random() < 0.5 ? '#fff' : '#3a2f2a';
    g.lineWidth = 0.6;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 2, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  g.globalAlpha = 1;
  return c;
}

// petits outils de dessin
export const P = {
  // forme aquarellée + trait de crayon
  wc: (d, fill, op = 1) => `<path d="${d}" fill="${fill}" opacity="${op}"/>`,
  line: (d, w = 1.6, col = '#3b2f33', op = 0.9) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`,
  rnd: (s) => { let x = s; return () => ((x = (x * 16807) % 2147483647) / 2147483647); },
};
