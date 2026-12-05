/* Rastérisation des illustrations SVG en sprites (canvas) pour la boucle de jeu. */
import { defs, spriteStyle } from './art/kit.js';
import { bean, specialBean, miniBag, cookie, brownie, scone } from './art/objects.js';

export const LINE = 1.6; // épaisseur de trait commune, en px CSS

async function raster(inner, vb, size, pal, dpr) {
  const [, , vw, vh] = vb;
  const w = size;
  const h = (size * vh) / vw;
  const lw = (LINE * vw) / w;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(w * dpr)}" height="${Math.ceil(h * dpr)}" viewBox="${vb.join(' ')}">${spriteStyle(pal, lw)}${defs(pal)}${inner}</svg>`;
  const img = new Image();
  img.decoding = 'async';
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  try {
    await img.decode();
  } catch {
    await new Promise((r) => (img.onload = r));
  }
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * dpr);
  c.height = Math.ceil(h * dpr);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return { img: c, w, h };
}

/** Construit tous les sprites à la taille d'affichage (u = échelle de l'écran). */
export async function buildSprites(pal, u, dpr) {
  const S = 40 * u;
  const vb = [-20, -20, 40, 40];
  const roast = mixHex(pal.coffee, pal.taupe, 0.3);
  const jobs = {
    bean0: raster(bean(1), vb, S, pal, dpr),
    bean1: raster(bean(2, roast), vb, S, pal, dpr),
    bean2: raster(bean(3), vb, S * 0.94, pal, dpr),
    back0: raster(bean(1, null, true), vb, S, pal, dpr),
    back1: raster(bean(2, roast, true), vb, S, pal, dpr),
    special: raster(specialBean(), vb, S * 1.08, pal, dpr),
    bonus: raster(miniBag(), [-20, -24, 40, 48], S * 1.16, pal, dpr),
    cookie: raster(cookie(15, pal), vb, S * 1.18, pal, dpr),
    brownie: raster(brownie(), vb, S * 1.18, pal, dpr),
    scone: raster(scone(pal), vb, S * 1.18, pal, dpr),
  };
  const out = {};
  await Promise.all(Object.entries(jobs).map(async ([k, p]) => (out[k] = await p)));
  return out;
}

/** Illustration SVG autonome (data URL) pour les icônes de légende. */
export function svgURL(inner, vb, size, pal) {
  const lw = (LINE * vb[2]) / size;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${(size * vb[3]) / vb[2]}" viewBox="${vb.join(' ')}">${spriteStyle(pal, lw)}${defs(pal)}${inner}</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

function mixHex(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const c = (s) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return '#' + ((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1);
}
