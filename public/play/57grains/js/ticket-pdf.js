/* --------------------------------------------------------------------------
   Ticket de victoire → PDF (sans bibliothèque).
   Le ticket est redessiné en haute définition sur un canvas (mêmes polices,
   mêmes couleurs, même tampon), puis enveloppé dans un PDF d'une page
   au format 105 mm de large (A6, plus haut si le texte l'exige).
   -------------------------------------------------------------------------- */
import { defs, spriteStyle } from './art/kit.js';
import { bean } from './art/objects.js';

const PT = 4; // pixels par point PDF (≈ 288 dpi)
const W = 297.64; // 105 mm
const MIN_H = 419.53; // 148 mm (A6)
const F = {
  title: "Outfit, 'Avenir Next', 'Helvetica Neue', sans-serif",
  text: "'Inter Tight', 'Helvetica Neue', Arial, sans-serif",
  mono: "'Courier Prime', 'Courier New', monospace",
};

async function fontsReady() {
  if (!document.fonts?.load) return;
  const specs = ['800 20px Outfit', '700 20px Outfit', '400 12px "Inter Tight"', '500 12px "Inter Tight"', '400 12px "Courier Prime"', '700 12px "Courier Prime"'];
  await Promise.all(specs.map((s) => document.fonts.load(s, 'Aé57').catch(() => null)));
}

function loadImage(src) {
  const img = new Image();
  img.src = src;
  return img.decode().then(() => img, () => null);
}

/** Illustration SVG du kit → image, avec un trait de 1,2 pt à la taille voulue. */
function svgImage(inner, vb, sizePt, pal) {
  const px = Math.ceil(sizePt * PT);
  const h = Math.ceil((px * vb[3]) / vb[2]);
  const lw = (1.2 * vb[2]) / sizePt;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${h}" viewBox="${vb.join(' ')}">${spriteStyle(pal, lw)}${defs(pal)}${inner}</svg>`;
  return loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
}

/* ---------- texte ---------- */
const setFont = (c, weight, size, fam) => (c.font = `${weight} ${size}px ${fam}`);
const hasLS = typeof CanvasRenderingContext2D !== 'undefined' && 'letterSpacing' in CanvasRenderingContext2D.prototype;

function textWidth(c, s, ls = 0) {
  if (!ls) return c.measureText(s).width;
  return [...s].reduce((a, ch) => a + c.measureText(ch).width, 0) + ls * Math.max(0, [...s].length - 1);
}
/** Texte avec interlettrage, aligné à gauche, au centre ou à droite. Renvoie sa largeur. */
function spaced(c, s, x, y, ls = 0, align = 'left') {
  const w = textWidth(c, s, ls);
  const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  c.textAlign = 'left';
  if (!ls) c.fillText(s, x0, y);
  else if (hasLS) {
    c.letterSpacing = `${ls}px`;
    c.fillText(s, x0, y);
    c.letterSpacing = '0px';
  } else {
    let cx = x0;
    for (const ch of s) {
      c.fillText(ch, cx, y);
      cx += c.measureText(ch).width + ls;
    }
  }
  return w;
}
function wrap(c, text, maxW, ls = 0) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? line + ' ' + word : word;
      if (line && textWidth(c, next, ls) > maxW) {
        out.push(line);
        line = word;
      } else line = next;
    }
    out.push(line);
  }
  return out;
}

/* ---------- tampon « VALIDÉ » (même dessin que l'écran de victoire) ---------- */
function drawStamp(c, cx, cy, size, pal, brand) {
  const k = size / 100;
  c.save();
  c.translate(cx, cy);
  c.rotate((-10 * Math.PI) / 180);
  c.scale(k, k);
  c.globalAlpha = 0.92;
  c.strokeStyle = c.fillStyle = pal.accent;
  for (const [r, w] of [[45, 3], [40.5, 1], [24, 1]]) {
    c.lineWidth = w;
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.stroke();
  }
  // texte circulaire
  setFont(c, 700, 8.6, F.mono);
  const ring = `${brand.toUpperCase()} · DÉMO · ${brand.toUpperCase()} · DÉMO ·`;
  let a = -Math.PI / 2;
  for (const ch of ring) {
    const cw = c.measureText(ch).width;
    const step = (cw + 1.2) / 35;
    c.save();
    c.rotate(a + cw / 2 / 35 + Math.PI / 2);
    c.fillText(ch, -cw / 2, -35);
    c.restore();
    a += step;
  }
  // bandeau central
  c.save();
  c.rotate((-8 * Math.PI) / 180);
  c.beginPath();
  c.roundRect ? c.roundRect(-34, -9, 68, 18, 2) : c.rect(-34, -9, 68, 18);
  c.fillStyle = pal.cream;
  c.fill();
  c.lineWidth = 2;
  c.stroke();
  c.fillStyle = pal.accent;
  setFont(c, 800, 14, F.title);
  spaced(c, 'VALIDÉ', 0, 5.2, 0.5, 'center');
  c.restore();
  // grain de l'encre
  c.fillStyle = pal.cream;
  for (let i = 0; i < 30; i++) {
    const t = Math.random() * Math.PI * 2;
    const r = 27 + Math.random() * 18;
    c.beginPath();
    c.arc(Math.cos(t) * r, Math.sin(t) * r, 0.5 + Math.random() * 1.1, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

/* ---------- logo (typographique ou image importée) ---------- */
function drawLogo(c, cfg, logoImg, baseline) {
  const pal = cfg.palette;
  if (logoImg) {
    const h = 40;
    const w = Math.min(200, (logoImg.width / logoImg.height) * h);
    c.drawImage(logoImg, (W - w) / 2, baseline - h + 6, w, (logoImg.height / logoImg.width) * w);
    return w;
  }
  const l = cfg.brand.logo || {};
  const word = l.word || cfg.brand.name;
  const size = 46;
  c.fillStyle = pal.taupe;
  setFont(c, 800, size * 0.36, F.title);
  const supW = l.sup ? textWidth(c, l.sup, -0.02 * size * 0.36) : 0;
  setFont(c, 800, size, F.title);
  const wordW = textWidth(c, word, -0.035 * size);
  const gap = l.sup ? size * 0.04 : 0;
  const x0 = (W - (supW + gap + wordW)) / 2;
  spaced(c, word, x0 + supW + gap, baseline, -0.035 * size);
  if (l.sup) {
    setFont(c, 800, size * 0.36, F.title);
    spaced(c, l.sup, x0, baseline - size * 0.7 + size * 0.36 * 0.7, -0.02 * size * 0.36);
  }
  return supW + gap + wordW;
}

function drawImg(c, img, x, y, w, rot = 0) {
  if (!img) return;
  const h = (img.height / img.width) * w;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.drawImage(img, -w / 2, -h / 2, w, h);
  c.restore();
}

/* ---------- la page ---------- */
function paint(c, cfg, im, stats, date) {
  const pal = cfg.palette;
  const rw = cfg.reward;
  const t = cfg.texts;
  const cx = W / 2;
  c.fillStyle = pal.paper;
  c.fillRect(0, 0, W, MIN_H * 2);

  // en-tête
  let y = 74;
  const lw = drawLogo(c, cfg, im.logo, y);
  if (!im.logo) {
    drawImg(c, im.bean0, cx - lw / 2 - 22, y - 26, 17, -0.5);
    drawImg(c, im.bean1, cx + lw / 2 + 20, y - 32, 14, 0.7);
    drawImg(c, im.bean0, cx + lw / 2 + 30, y - 12, 10, 2.2);
  }
  c.fillStyle = pal.taupe;
  setFont(c, 400, 8.5, F.text);
  y += 18;
  spaced(c, cfg.brand.addressLine || '', cx, y, 0, 'center');

  y += 32;
  c.fillStyle = pal.accent;
  setFont(c, 700, 11, F.title);
  spaced(c, t.winKicker, cx, y, 0, 'center');
  c.fillStyle = pal.taupe;
  setFont(c, 800, 24, F.title);
  for (const line of wrap(c, t.winTitle, 250, -0.84)) {
    y += 25;
    spaced(c, line, cx, y, -0.84, 'center');
  }
  setFont(c, 400, 10, F.text);
  for (const line of wrap(c, t.winLine, 240)) {
    y += 14;
    spaced(c, line, cx, y, 0, 'center');
  }
  if (stats?.score) {
    y += 16;
    setFont(c, 500, 9.5, F.text);
    const secs = Number(stats.time || 0).toFixed(1).replace('.', ',');
    spaced(c, `${stats.score} grains récoltés en ${secs} s`, cx, y, 0, 'center');
  }

  // ticket
  const tw = 250;
  const sideW = 72;
  const mw = tw - sideW;
  const tx = (W - tw) / 2;
  const ty = y + 20;
  const L = tx + 16;
  const maxW = mw - 28;
  setFont(c, 700, 8, F.mono);
  const kick = rw.kicker.toUpperCase();
  const kickW = textWidth(c, kick, 0.96);
  setFont(c, 800, 22, F.title);
  const titleLines = wrap(c, rw.title, maxW, -0.55);
  setFont(c, 400, 10, F.mono);
  const txtLines = wrap(c, rw.text, maxW);
  setFont(c, 400, 7.8, F.mono);
  const condLines = (rw.conditions || []).flatMap((s) => wrap(c, s, maxW));
  const rowY = ty + 14 + 16 + 4 + titleLines.length * 21 + 4 + txtLines.length * 13 + (condLines.length ? 6 + condLines.length * 10.4 : 0) + 10;
  const th = rowY + 24 - ty;

  const box = (inset, r) => {
    c.beginPath();
    if (c.roundRect) c.roundRect(tx + inset, ty + inset, tw - inset * 2, th - inset * 2, r);
    else c.rect(tx + inset, ty + inset, tw - inset * 2, th - inset * 2);
  };
  box(0, 3);
  c.fillStyle = pal.cream;
  c.fill();

  // contenu
  c.fillStyle = c.strokeStyle = pal.ink;
  let yy = ty + 14;
  c.lineWidth = 1;
  c.beginPath();
  c.ellipse(L + (kickW + 22) / 2, yy + 8, (kickW + 22) / 2, 8, 0, 0, Math.PI * 2);
  c.stroke();
  setFont(c, 700, 8, F.mono);
  spaced(c, kick, L + 11, yy + 10.8, 0.96);
  yy += 16 + 4;
  c.fillStyle = pal.taupe;
  setFont(c, 800, 22, F.title);
  for (const line of titleLines) {
    yy += 21;
    spaced(c, line, L, yy - 3, -0.55);
  }
  yy += 4;
  c.fillStyle = pal.ink;
  setFont(c, 400, 10, F.mono);
  for (const line of txtLines) {
    yy += 13;
    spaced(c, line, L, yy - 2.5);
  }
  if (condLines.length) {
    yy += 6;
    c.globalAlpha = 0.85;
    setFont(c, 400, 7.8, F.mono);
    for (const line of condLines) {
      yy += 10.4;
      spaced(c, line, L, yy - 2);
    }
    c.globalAlpha = 1;
  }
  // rangée du bas : enseigne | code
  c.lineWidth = 0.8;
  c.beginPath();
  c.moveTo(tx, rowY);
  c.lineTo(tx + mw, rowY);
  setFont(c, 700, 7.6, F.mono);
  const code = rw.code.toUpperCase();
  const codeW = textWidth(c, code, 0.46);
  const divX = tx + mw - codeW - 20;
  c.moveTo(divX, rowY);
  c.lineTo(divX, ty + th);
  c.stroke();
  spaced(c, cfg.brand.name.toUpperCase(), L, rowY + 15, 0.46);
  spaced(c, code, divX + 10, rowY + 15, 0.46);

  // colonne de droite
  // (illustration en haut, tampon en bas : rien ne masque le texte ni le code)
  const sx = tx + mw + sideW / 2;
  const artY = ty + Math.max(42, Math.min(th / 2 - 22, th - 122));
  drawImg(c, im.art, sx, artY, 50);
  setFont(c, 700, 7, F.mono);
  spaced(c, 'POUR VOUS', sx, artY + 36, 0.7, 'center');

  // pointillés, encoches, doubles bordures
  c.strokeStyle = pal.ink;
  c.lineWidth = 1.3;
  c.setLineDash([3.2, 2.6]);
  c.beginPath();
  c.moveTo(tx + mw, ty);
  c.lineTo(tx + mw, ty + th);
  c.stroke();
  c.setLineDash([]);
  c.save();
  box(0, 3);
  c.clip();
  for (const ny of [ty, ty + th]) {
    c.beginPath();
    c.arc(tx + mw, ny, 8, 0, Math.PI * 2);
    c.fillStyle = pal.paper;
    c.fill();
    c.stroke();
  }
  c.restore();
  c.globalAlpha = 0.75;
  c.lineWidth = 0.8;
  box(4, 1);
  c.stroke();
  c.globalAlpha = 1;
  c.lineWidth = 1.5;
  box(0, 3);
  c.stroke();

  drawStamp(c, sx - 3, ty + th - 40, 66, pal, cfg.brand.name);

  // mention de démonstration
  y = ty + th + 26;
  c.fillStyle = pal.accent;
  setFont(c, 700, 8.5, F.mono);
  for (const line of wrap(c, rw.disclaimer, 250)) {
    spaced(c, line, cx, y, 0.17, 'center');
    y += 11;
  }
  return y;
}

function paintFooter(c, cfg, H, date) {
  const pal = cfg.palette;
  const d = date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const h = `${date.getHours()} h ${String(date.getMinutes()).padStart(2, '0')}`;
  c.fillStyle = pal.ink;
  setFont(c, 400, 7.5, F.mono);
  spaced(c, `Ticket obtenu le ${d} à ${h}`, W / 2, H - 34, 0, 'center');
  c.fillStyle = pal.taupe;
  c.globalAlpha = 0.75;
  setFont(c, 400, 7.5, F.text);
  spaced(c, cfg.texts.prototype, W / 2, H - 21, 0, 'center');
  c.globalAlpha = 1;
  // filet d'encadrement, comme une carte imprimée
  c.strokeStyle = pal.ink;
  c.globalAlpha = 0.35;
  c.lineWidth = 0.6;
  c.strokeRect(10, 10, W - 20, H - 20);
  c.globalAlpha = 1;
}

/* ---------- PDF minimal : une page, une image JPEG ---------- */
function pdfFromJpeg(jpg, pw, ph, pageW, pageH, title, date) {
  const chunks = [];
  const offs = [];
  let len = 0;
  const add = (s) => {
    const b = typeof s === 'string' ? Uint8Array.from(s, (ch) => ch.charCodeAt(0) & 255) : s;
    chunks.push(b);
    len += b.length;
  };
  const obj = (n, body) => {
    offs[n] = len;
    add(`${n} 0 obj\n${body}\nendobj\n`);
  };
  const n2 = (v) => v.toFixed(2);
  let hex = '<FEFF';
  for (let i = 0; i < title.length; i++) hex += title.charCodeAt(i).toString(16).padStart(4, '0').toUpperCase();
  hex += '>';
  const p2 = (v) => String(v).padStart(2, '0');
  const when = `${date.getFullYear()}${p2(date.getMonth() + 1)}${p2(date.getDate())}${p2(date.getHours())}${p2(date.getMinutes())}${p2(date.getSeconds())}`;

  add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n2(pageW)} ${n2(pageH)}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  offs[4] = len;
  add(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pw} /Height ${ph} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`);
  add(jpg);
  add('\nendstream\nendobj\n');
  const cs = `q ${n2(pageW)} 0 0 ${n2(pageH)} 0 0 cm /Im0 Do Q`;
  obj(5, `<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`);
  obj(6, `<< /Title ${hex} /Creator (Chaque grain compte) /CreationDate (D:${when}) >>`);
  const xref = len;
  add(`xref\n0 7\n0000000000 65535 f \n${offs.slice(1).map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('')}`);
  add(`trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks, { type: 'application/pdf' });
}

/**
 * Fabrique le PDF du ticket.
 * @param {{cfg: object, art: {vb: string, svg: string}, stats?: {score: number, time: number}, date?: Date}} o
 * @returns {Promise<{blob: Blob, name: string, title: string}>}
 */
export async function ticketPDF({ cfg, art, stats, date = new Date() }) {
  const pal = cfg.palette;
  const roast = pal.coffee;
  const [, im] = await Promise.all([
    fontsReady(),
    (async () => {
      const [artImg, bean0, bean1, logo] = await Promise.all([
        svgImage(art.svg, art.vb.split(/\s+/).map(Number), 52, pal),
        svgImage(bean(1), [-20, -20, 40, 40], 17, pal),
        svgImage(bean(2, roast), [-20, -20, 40, 40], 14, pal),
        cfg.brand.logoImage ? loadImage(cfg.brand.logoImage) : null,
      ]);
      return { art: artImg, bean0, bean1, logo };
    })(),
  ]);

  const big = document.createElement('canvas');
  big.width = Math.round(W * PT);
  big.height = Math.round(MIN_H * 2 * PT);
  const bc = big.getContext('2d');
  bc.scale(PT, PT);
  bc.textBaseline = 'alphabetic';
  const end = paint(bc, cfg, im, stats, date);
  const H = Math.max(MIN_H, end + 44);

  const out = document.createElement('canvas');
  out.width = big.width;
  out.height = Math.round(H * PT);
  const oc = out.getContext('2d');
  oc.fillStyle = pal.paper;
  oc.fillRect(0, 0, out.width, out.height);
  oc.drawImage(big, 0, 0);
  oc.scale(PT, PT);
  paintFooter(oc, cfg, H, date);

  const jpeg = await new Promise((res, rej) => out.toBlob((b) => (b ? res(b) : rej(new Error('toBlob'))), 'image/jpeg', 0.92));
  const bytes = new Uint8Array(await jpeg.arrayBuffer());
  const title = `${cfg.reward.title} — ${cfg.brand.name} (démonstration)`;
  const slug = cfg.brand.name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return { blob: pdfFromJpeg(bytes, out.width, out.height, W, H, title, date), name: `ticket-${slug || 'demo'}-demo.pdf`, title };
}

/**
 * Enregistre le PDF : feuille de partage sur mobile (« Enregistrer dans Fichiers »),
 * téléchargement classique ailleurs.
 * @returns {Promise<'shared'|'downloaded'|'cancelled'>}
 */
export async function savePDF({ blob, name, title }) {
  const touch = matchMedia('(pointer: coarse)').matches;
  let file = null;
  try {
    file = new File([blob], name, { type: 'application/pdf' });
  } catch {
    /* anciens navigateurs */
  }
  if (touch && file && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return 'shared';
    } catch (e) {
      if (e?.name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.rel = 'noopener';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return 'downloaded';
}
