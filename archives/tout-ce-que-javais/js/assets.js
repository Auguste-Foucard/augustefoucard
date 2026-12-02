// TOUT CE QUE J'AVAIS — les illustrations.
//
// Toutes les images du jeu sont décrites dans art/catalogue.json (identifiant, taille, place dans le cadre,
// repères : visage, écran de l'appareil, bout des doigts…). Le code ne connaît que les identifiants.
//
// Pour chaque identifiant, l'image est cherchée dans cet ordre :
//   1. une image déposée dans l'atelier (atelier.html), gardée dans ce navigateur ;
//   2. art/<fichier>.webp, puis .png, puis .jpg ;
//   3. sinon, une maquette au crayon est dessinée à sa place : le jeu reste jouable.
//
// Les images peuvent être livrées « plein cadre » (même taille que la plaque, personnage à sa place) :
// elles sont recadrées automatiquement. Les variantes d'expression livrées comme l'image entière
// retouchée sont découpées sur la zone du visage, avec des bords fondus.

const BASE = new URL('../art/', import.meta.url).href;
const DB = 'tcja-atelier', STORE = 'fichiers';

// ---------- mémoire locale de l'atelier (IndexedDB) ----------
function db() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
export const local = {
  async get(k) { try { const d = await db(); return await new Promise((res) => { const q = d.transaction(STORE).objectStore(STORE).get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); }); } catch (e) { return undefined; } },
  async set(k, v) { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(STORE, 'readwrite'); t.objectStore(STORE).put(v, k); t.oncomplete = res; t.onerror = rej; }); },
  async del(k) { const d = await db(); return new Promise((res) => { const t = d.transaction(STORE, 'readwrite'); t.objectStore(STORE).delete(k); t.oncomplete = res; }); },
  async keys() { try { const d = await db(); return await new Promise((res) => { const q = d.transaction(STORE).objectStore(STORE).getAllKeys(); q.onsuccess = () => res(q.result); q.onerror = () => res([]); }); } catch (e) { return []; } },
};

let catalogue = null;
export async function loadCatalogue() {
  if (catalogue) return catalogue;
  try { await Promise.all([document.fonts.load('48px Caveat'), document.fonts.load('500 48px Caveat')]); } catch (e) {}
  const c = await (await fetch(BASE + 'catalogue.json', { cache: 'no-cache' })).json();
  c.byId = {};
  for (const a of c.assets) c.byId[a.id] = a;
  // illustrations provisoires : vignettes et images d'ambiance déjà fournies, utilisées tant que la vraie manque
  try { c.provisoires = await (await fetch(BASE + 'provisoires.json', { cache: 'no-cache' })).json(); } catch (e) { c.provisoires = {}; }
  // repères ajustés dans l'atelier
  for (const k of await local.keys()) {
    if (!k.startsWith('ancres:')) continue;
    const a = c.byId[k.slice(7)];
    if (a) a.ancres = Object.assign({}, a.ancres, await local.get(k));
  }
  catalogue = c;
  return c;
}

function loadImage(src) {
  return new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
}
export async function sourceOf(spec, { useLocal = true } = {}) {
  if (useLocal) {
    const blob = await local.get('img:' + spec.id);
    if (blob) { const u = URL.createObjectURL(blob); const im = await loadImage(u); if (im) return { im, from: 'atelier', url: u }; }
  }
  const exts = spec.ext ? [spec.ext] : ['webp', 'png', 'jpg'];
  for (const e of exts) { const im = await loadImage(BASE + spec.fichier + '.' + e); if (im) return { im, from: 'fichier' }; }
  return null;
}

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

// cadre opaque détecté dans une image (pour recadrer les calques livrés plein cadre)
function alphaBox(src, W, H) {
  const k = Math.min(1, 256 / Math.max(W, H));
  const c = canvas(W * k, H * k), g = c.getContext('2d');
  g.drawImage(src, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null;
  const m = 2;
  return [Math.max(0, (x0 - m) / k), Math.max(0, (y0 - m) / k), Math.min(W, (x1 + m + 1) / k) - Math.max(0, (x0 - m) / k), Math.min(H, (y1 + m + 1) / k) - Math.max(0, (y0 - m) / k)];
}
function hasAlpha(im) {
  const c = canvas(64, 64), g = c.getContext('2d'); g.drawImage(im, 0, 0, 64, 64);
  const d = g.getImageData(0, 0, 64, 64).data;
  for (let i = 3; i < d.length; i += 16) if (d[i] < 250) return true;
  return false;
}

export class Assets {
  constructor(game) { this.game = game; this.cache = new Map(); }
  get toile() { return catalogue.toile; }
  spec(id) { return catalogue.byId[id]; }
  // densité : pixels réels par unité du monde, selon l'écran
  density(spec, zoom = 1) {
    const g = this.game;
    const dev = g ? g.vs * g.dpr : 1;
    return Math.min(2, Math.max(0.35, dev * zoom * 1.05));
  }
  async get(id, { zoom = 1, placeholder = true } = {}) {
    const key = id + '@' + zoom;
    if (this.cache.has(key)) return this.cache.get(key);
    const p = this.build(id, zoom, placeholder);
    this.cache.set(key, p);
    return p;
  }
  release(prefix) { for (const k of [...this.cache.keys()]) if (k.startsWith(prefix)) this.cache.delete(k); }

  // une image provisoire (recadrée dans une planche ou une image d'ambiance) : affichée « en vignette »
  async provisoire(id) {
    const pv = catalogue.provisoires && catalogue.provisoires[id];
    if (!pv) return null;
    const im = await loadImage(BASE + pv.src + '.webp');
    if (!im) return null;
    const [cx, cy, cw, ch] = pv.crop ? scaleCrop(pv.crop, im, pv.src) : [0, 0, im.naturalWidth, im.naturalHeight];
    const c = canvas(cw, ch);
    c.getContext('2d').drawImage(im, cx, cy, cw, ch, 0, 0, cw, ch);
    return { id, spec: this.spec(id) || { id, type: 'provisoire' }, from: 'provisoire', provisoire: true, note: pv.note, c, x: 0, y: 0, w: cw, h: ch, aspect: cw / ch, ancres: {} };
  }

  async build(id, zoom, placeholder) {
    const spec = this.spec(id);
    if (!spec) {
      const pv = await this.provisoire(id);
      if (pv) return pv;
      throw new Error('Illustration inconnue : ' + id);
    }
    const T = this.toile;
    const src = await sourceOf(spec);
    const d = this.density(spec, spec.zoomable ? zoom : 1);
    if (!src) {
      // illustration absente : son « secours » (même cadrage) la remplace si elle existe — sans boucle
      if (spec.secours && !this._secours?.has(id)) {
        this._secours = this._secours || new Set(); this._secours.add(id);
        const s = await this.build(spec.secours, zoom, false);
        this._secours.delete(id);
        if (s) return Object.assign({}, s, { id, spec, from: 'secours:' + spec.secours, ancres: Object.assign({}, spec.ancres, s.ancres) });
      }
      const pv = await this.provisoire(id);
      if (pv) return pv;
      return placeholder ? this.placeholder(spec, d) : null;
    }
    const im = src.im, W = im.naturalWidth, H = im.naturalHeight;
    const full = Math.abs(W / H - T.w / T.h) < 0.03 && W >= 1000;
    let box;
    const out = { id, spec, from: src.from, density: d, ancres: spec.ancres || {} };
    if (spec.type === 'plaque' || (spec.type === 'ui' && spec.taille[0] === T.w) || spec.type === 'photo') {
      // plaque : couvre toute la toile
      box = [0, 0, T.w, T.h];
      out.c = canvas(T.w * d, T.h * d);
      const sc = Math.max(T.w / W, T.h / H);
      const sw = T.w / sc, sh = T.h / sc;
      out.c.getContext('2d').drawImage(im, (W - sw) / 2, (H - sh) / 2, sw, sh, 0, 0, out.c.width, out.c.height);
    } else if (spec.box && src.from === 'fichier') {
      // déjà recadrée par scripts/tcja/prepare_art.py
      box = spec.box;
      out.c = canvas(box[2] * d, box[3] * d);
      out.c.getContext('2d').drawImage(im, 0, 0, out.c.width, out.c.height);
    } else if (spec.type === 'variante' && spec.patch) {
      // variante d'expression : on prend la zone du visage dans l'image entière, bords fondus
      const base = this.spec(spec.base);
      box = (spec.ancres && spec.ancres[spec.patch]) || (base.ancres && base.ancres[spec.patch]);
      if (!box) return placeholder ? this.placeholder(spec, d) : null;
      const sx = W / T.w, sy = H / T.h;
      out.c = canvas(box[2] * d, box[3] * d);
      const g = out.c.getContext('2d');
      g.drawImage(im, box[0] * sx, box[1] * sy, box[2] * sx, box[3] * sy, 0, 0, out.c.width, out.c.height);
      if (!hasAlpha(im)) feather(out.c, 0.16);
    } else if (full) {
      // plein cadre : on recadre sur la partie visible
      const sx = W / T.w;
      const b = alphaBox(im, W, H) || [0, 0, W, H];
      box = [b[0] / sx, b[1] / sx, b[2] / sx, b[3] / sx];
      out.c = canvas(box[2] * d, box[3] * d);
      out.c.getContext('2d').drawImage(im, b[0], b[1], b[2], b[3], 0, 0, out.c.width, out.c.height);
    } else {
      // image recadrée sans position : on la pose dans sa zone (en bas, centrée) ou à sa taille
      const z = spec.zone || [0, 0, spec.taille[0], spec.taille[1]];
      const k = Math.min(z[2] / W, z[3] / H);
      box = [z[0] + (z[2] - W * k) / 2, z[1] + z[3] - H * k, W * k, H * k];
      out.c = canvas(box[2] * d, box[3] * d);
      out.c.getContext('2d').drawImage(im, 0, 0, out.c.width, out.c.height);
    }
    if (src.url) URL.revokeObjectURL(src.url);
    [out.x, out.y, out.w, out.h] = box;
    return out;
  }

  // maquette au crayon, à la place d'une illustration manquante
  placeholder(spec, d) {
    const T = this.toile;
    const out = { id: spec.id, spec, from: 'maquette', density: d, ancres: spec.ancres || {}, placeholder: true };
    let box;
    if (spec.type === 'plaque') box = [0, 0, T.w, T.h];
    else if (spec.type === 'variante') box = (spec.ancres && spec.ancres[spec.patch]) || (this.spec(spec.base).ancres || {})[spec.patch] || this.spec(spec.base).zone || [0, 0, 300, 200];
    else box = spec.zone || [0, 0, spec.taille[0], spec.taille[1]];
    [out.x, out.y, out.w, out.h] = box;
    const dd = Math.min(d, 0.6);
    out.density = dd;
    const c = (out.c = canvas(box[2] * dd, box[3] * dd));
    const g = c.getContext('2d');
    g.scale(dd, dd);
    const hue = [...spec.scene].reduce((a, ch) => a + ch.charCodeAt(0) * 13, 0) % 360;
    const ink = '#4a3a44';
    const font = (px, w = 400) => `${w} ${px}px Caveat, 'Segoe Print', cursive`;
    if (spec.type === 'plaque') {
      const gr = g.createLinearGradient(0, 0, 0, T.h);
      gr.addColorStop(0, `hsl(${hue} 22% 38%)`); gr.addColorStop(0.62, `hsl(${(hue + 30) % 360} 25% 62%)`); gr.addColorStop(1, `hsl(${hue} 18% 74%)`);
      g.fillStyle = gr; g.fillRect(0, 0, T.w, T.h);
      g.strokeStyle = 'rgba(255,248,236,0.35)'; g.lineWidth = 3; g.setLineDash([18, 14]);
      const z = T.zoneSure; g.strokeRect(z[0], z[1], z[2], z[3]); g.setLineDash([]);
      g.fillStyle = 'rgba(255,248,236,0.9)'; g.font = font(110, 500); g.textAlign = 'center';
      g.fillText('à illustrer', T.w / 2, T.h * 0.42);
      g.font = font(72); g.fillText(spec.id, T.w / 2, T.h * 0.42 + 100);
      g.font = font(48); g.fillStyle = 'rgba(255,248,236,0.75)';
      wrap(g, spec.cadrage || '', T.w / 2, T.h * 0.42 + 190, T.w * 0.62, 58, 5);
    } else {
      g.fillStyle = spec.type === 'variante' ? 'rgba(250,235,215,0.0)' : 'rgba(214,180,150,0.38)';
      round(g, 6, 6, box[2] - 12, box[3] - 12, 40); g.fill();
      g.strokeStyle = 'rgba(74,58,68,0.75)'; g.lineWidth = 5; g.setLineDash(spec.type === 'variante' ? [10, 10] : []); g.stroke(); g.setLineDash([]);
      g.fillStyle = ink; g.textAlign = 'center';
      const fs = Math.max(30, Math.min(64, box[2] / 9));
      g.font = font(fs, 500);
      const label = spec.type === 'variante' ? '~' + spec.id.split('~')[1] : spec.id;
      g.fillText(label, box[2] / 2, Math.min(box[3] - 30, fs * 1.6));
      if (spec.type !== 'variante') { g.font = font(fs * 0.62); wrap(g, spec.expression || spec.personnages || '', box[2] / 2, fs * 2.6, box[2] * 0.86, fs * 0.74, 6); }
    }
    // repères visibles
    for (const [k, v] of Object.entries(spec.ancres || {})) {
      g.strokeStyle = 'rgba(160,60,70,0.85)'; g.lineWidth = 4; g.fillStyle = 'rgba(160,60,70,0.85)';
      const ox = spec.type === 'plaque' ? 0 : box[0], oy = spec.type === 'plaque' ? 0 : box[1];
      if (v.length === 4) { g.strokeRect(v[0] - ox, v[1] - oy, v[2], v[3]); }
      else { g.beginPath(); g.arc(v[0] - ox, v[1] - oy, 16, 0, 6.283); g.stroke(); }
      g.font = font(40); g.textAlign = 'left'; g.fillText(k, v[0] - ox + 22, v[1] - oy - 10);
    }
    return out;
  }
}

// les recadrages sont notés sur une planche de 1536 px de large : on les ramène à la taille réelle du fichier
function scaleCrop(crop, im, src) {
  const k = /^t00\//.test(src) ? im.naturalWidth / 3072 : im.naturalWidth / 1536;
  return crop.map((v) => Math.round(v * k));
}
function round(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function wrap(g, text, x, y, maxW, lh, maxLines) {
  const words = text.split(' '); let line = '', n = 0;
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; if (++n >= maxLines - 1) { g.fillText(line + '…', x, y); return; } }
    else line = t;
  }
  if (line) g.fillText(line, x, y);
}
// bords fondus (pour les variantes découpées dans une image opaque)
export function feather(c, f = 0.15) {
  const g = c.getContext('2d');
  const w = c.width, h = c.height, m = Math.min(w, h) * f;
  g.globalCompositeOperation = 'destination-in';
  const mask = canvas(w, h), mg = mask.getContext('2d');
  const lin = (x0, y0, x1, y1) => { const gr = mg.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); return gr; };
  mg.fillStyle = '#000'; mg.fillRect(0, 0, w, h);
  mg.globalCompositeOperation = 'destination-in';
  mg.fillStyle = lin(0, 0, m, 0); mg.fillRect(0, 0, w, h);
  mg.fillStyle = lin(w, 0, w - m, 0); mg.fillRect(0, 0, w, h);
  mg.fillStyle = lin(0, 0, 0, m); mg.fillRect(0, 0, w, h);
  mg.fillStyle = lin(0, h, 0, h - m); mg.fillRect(0, 0, w, h);
  g.drawImage(mask, 0, 0);
  g.globalCompositeOperation = 'source-over';
}

// ---------- effets calculés à partir des illustrations ----------
// flou de profondeur (le viseur) : réduction puis agrandissement lissé — marche partout, iPhone compris
export function blurred(img, amount = 1) {
  img._blur = img._blur || {};
  if (img._blur[amount]) return img._blur[amount];
  let src = img.c, w = src.width, h = src.height;
  const target = Math.max(8, Math.round(w / (6 + 10 * amount)));
  while (w / 2 > target) { const c = canvas(w / 2, h / 2); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); src = c; w = c.width; h = c.height; }
  const out = canvas(img.c.width / 2, img.c.height / 2);
  const g = out.getContext('2d'); g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, out.width, out.height);
  return (img._blur[amount] = out);
}
// carte de lumière : les zones claires et chaudes de la plaque (lampes, fenêtres, guirlandes)
export function lightMap(img) {
  if (img._light !== undefined) return img._light;
  if (img.placeholder) return (img._light = null);
  const w = 384, h = Math.round((w * img.c.height) / img.c.width);
  const c = canvas(w, h), g = c.getContext('2d');
  g.drawImage(img.c, 0, 0, w, h);
  const id = g.getImageData(0, 0, w, h), d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], gg = d[i + 1], b = d[i + 2];
    const L = (0.3 * r + 0.59 * gg + 0.11 * b) / 255;
    const k = Math.max(0, Math.min(1, (L - 0.68) / 0.25)) * (r >= b ? 1 : 0.4);
    d[i + 3] = k * 255;
  }
  g.putImageData(id, 0, 0);
  const out = canvas(w * 2, h * 2), og = out.getContext('2d');
  og.drawImage(c, 0, 0, out.width, out.height);
  return (img._light = out);
}
// teinte « souvenir » (sépia pâle)
export function sepia(img) {
  if (img._sepia) return img._sepia;
  const c = canvas(img.c.width, img.c.height), g = c.getContext('2d');
  g.drawImage(img.c, 0, 0);
  g.globalCompositeOperation = 'saturation'; g.fillStyle = '#888'; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(214,170,120,0.45)'; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(img.c, 0, 0);
  return (img._sepia = c);
}

// ---------- dessin ----------
export function draw(g, img, { alpha = 1, blur = 0, dx = 0, dy = 0, scale = 1, pivot = null, breathe = 0, ghost = 0, c = null } = {}) {
  if (!img || alpha <= 0.005) return;
  g.save();
  g.globalAlpha *= alpha;
  if (scale !== 1 || breathe) {
    const p = pivot || [img.x + img.w / 2, img.y + img.h];
    g.translate(p[0] + dx, p[1] + dy); g.scale(scale, scale * (1 + breathe)); g.translate(-p[0], -p[1]);
  } else g.translate(dx, dy);
  if (ghost) g.drawImage(sepia(img), img.x, img.y, img.w, img.h);
  else if (c) g.drawImage(c, img.x, img.y, img.w, img.h);
  else {
    if (blur > 0.02) g.drawImage(blurred(img), img.x, img.y, img.w, img.h);
    if (blur < 0.98) { g.globalAlpha *= 1 - (blur > 0.02 ? blur : 0); g.drawImage(img.c, img.x, img.y, img.w, img.h); }
  }
  g.restore();
}
