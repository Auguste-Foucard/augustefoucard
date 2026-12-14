// La chambre. Le même cadre à chaque visite, pour que le chemin se voie sans un mot : au début une pièce froide et
// impersonnelle (des cartons, des plantes fanées, des murs nus, une lumière bleue) ; puis chaque petit bonheur y laisse
// une trace (la tasse du premier café, la pluie dans un bocal, le coussin du chat, une photo de Cookie, la carte de
// Nélya, la carte du ciel…). Les plantes reprennent, les cartons disparaissent, une guirlande s'allume, la couverture
// se couvre de pièces de couleur, la lumière se réchauffe, la fenêtre s'anime. Rien de luxueux : juste plus vivant.
//
// Rendu : les éléments immobiles sont peints une fois dans une toile hors écran (trois variantes du frémissement du trait,
// comme le reste du jeu), repeinte seulement quand l'ensemble des traces change. Ce qui vit (ciel, rideaux, plantes,
// lumières, personnage, chat) est dessiné à chaque image. Une trace nouvelle depuis la dernière visite éclot sous les
// yeux du joueur, comme une goutte d'aquarelle qui s'étale.
import { smoothFacing, turnHop, TURN_T } from './turn.js';
import { G, SAVE, save, until, sleep, camTo } from './engine.js';
import { stroke, fill, blob, INK, NIGHT, BODY, ink } from './ink.js';
import { glow } from './light.js';
import { PAL, obj, wash, floor, ROOM, curtains, plant, bed, nightstand, cityBand, glassSheen } from './draw.js';
import { Hero } from './hero.js';
import { Cat } from './cat.js';
import { haptic } from './haptics.js';
import { GOM, ORDER as GOM_ORDER } from './sticker.js';
import { audio } from './audio.js';
import { TAU, clamp, lerp, rand, smooth, easeInOut, easeOut, noise2 } from './util.js';
import { Backdrop, coverBox, gouache, shadow, windowLight } from './vie.js';

const N = (v) => +v.toFixed(1);
const M = ROOM.mat, F = ROOM.floor;
const circ = (x, y, rx, ry = rx, seed = 0, irr = 0.03, n = 22) => [blob(x, y, rx, ry, seed, irr, n, 0.06)];
const line = (ctx, d, a = 0.45, w = 0.8, seed = 0, color = INK) => stroke(ctx, d, { w, a, double: false, halo: 0, seed, color });
const tape = (ctx, x, y, r, w = 9, h = 3.4) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.globalAlpha = 0.32; ctx.fillStyle = '#f0e2c4'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.restore(); ctx.globalAlpha = 1; };
/** Couleur franche (crayon, fruit, botte) qui ne s'allume qu'avec le monde : sinon, le trait crème. */
const tint = (key, h, s, l) => ((G.color[key] || 0) > 0.3 ? `hsl(${h},${s}%,${l}%)` : INK);

// ---------- La guirlande d'ampoules (au-dessus de la fenêtre) ----------
const qpt = (a, c, b, u) => [(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1]];
const WIRE = [[[6, 150], [64, 194], [122, 166]], [[122, 166], [250, 208], [386, 166]]];
const BULBS = []; WIRE.forEach(([a, c, b], si) => { const n = si ? 9 : 4; for (let i = 1; i <= n; i++) { const u = (i - 0.5) / n; const p = qpt(a, c, b, u); BULBS.push([p[0], p[1] + 3, [44, 26, 346, 36, 18][BULBS.length % 5]]); } });
// la ficelle des photos (au-dessus du lit)
const PH = [[22, 468], [86, 490], [150, 470]]; const phAt = (u) => qpt(PH[0], PH[1], PH[2], u);
// plus tard : une seconde ficelle de photos (sous la carte du ciel), une seconde guirlande drapée au-dessus du lit
const PH2 = [[20, 334], [74, 352], [132, 336]]; const ph2At = (u) => qpt(PH2[0], PH2[1], PH2[2], u);
const WIRE2 = [[34, 514], [104, 538], [176, 516]]; const BULBS2 = []; for (let i = 1; i <= 8; i++) { const q = qpt(...WIRE2, (i - 0.5) / 8); BULBS2.push([q[0], q[1] + 2, [40, 28, 18, 48][i % 4]]); }
const STARMAP = [[44, 256], [58, 268], [76, 252], [92, 272], [106, 258], [70, 290], [52, 300], [96, 300], [84, 284]];

/** Une photo (ou une carte) pendue à la ficelle par une pince. */
function photo(ctx, u, rot, w, h, key, seed, inside, at = phAt) {
  const [x, y] = at(u); ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const d = `M${-w / 2} 2 L${w / 2} 2 L${w / 2} ${2 + h} L${-w / 2} ${2 + h} Z`; obj(ctx, d, { w: 1, seed, fill: '#1c1c4a', wash: key, wa: 0.3 });
  line(ctx, `M${-w / 2 + 2.5} 4.5 L${w / 2 - 2.5} 4.5 L${w / 2 - 2.5} ${h - 3} L${-w / 2 + 2.5} ${h - 3} Z`, 0.4, 0.6, seed + 1);
  inside(ctx); stroke(ctx, 'M-1 -3 L-1 4 M1 -3 L1 4', { w: 0.9, a: 0.7, double: false, halo: 0 }); ctx.restore();
}
function box(ctx, x, y, w, h, dep, seed, o = {}) { // un carton vu de trois quarts (face, dessus, côté)
  const f = `M${x} ${y} L${x} ${y - h} L${x + w} ${y - h} L${x + w} ${y} Z`, t = `M${x} ${y - h} L${x + dep} ${y - h - dep * 0.75} L${x + w + dep} ${y - h - dep * 0.75} L${x + w} ${y - h} Z`, sd = `M${x + w} ${y} L${x + w} ${y - h} L${x + w + dep} ${y - h - dep * 0.75} L${x + w + dep} ${y - dep * 0.75} Z`;
  obj(ctx, sd, { w: 1.2, seed: seed + 2, fill: '#191838', wash: 'peche', wa: 0.08 }); obj(ctx, f, { w: 1.3, seed, fill: '#22204a', wash: 'peche', wa: 0.12 }); if (!o.open) obj(ctx, t, { w: 1.2, seed: seed + 1, fill: '#2a2752', wash: 'peche', wa: 0.1 });
  if (!o.open) line(ctx, `M${x + dep * 0.5} ${y - h - dep * 0.38} L${x + w + dep * 0.5} ${y - h - dep * 0.38} M${x + w / 2} ${y - h} L${x + w / 2} ${y - h + 14}`, 0.4, 1.6, seed + 3);
}

// ---------- Les traces ----------
// key · z (ordre de peinture) · when(h, n) · box (pour l'éclosion) · draw · live (dessinée à chaque image, jamais en cache)
const TR = [
  // --- le mur ---
  { key: 'lights', z: 8, when: (h, n) => n >= 5, box: [0, 140, 400, 214], draw(ctx) {
    for (const [a, c, b] of WIRE) line(ctx, `M${a[0]} ${a[1]} Q${c[0]} ${c[1]} ${b[0]} ${b[1]}`, 0.55, 0.8, 401);
    BULBS.forEach(([x, y], i) => { obj(ctx, `M${N(x - 2.2)} ${N(y)} Q${N(x - 3.2)} ${N(y + 4.5)} ${N(x)} ${N(y + 6.5)} Q${N(x + 3.2)} ${N(y + 4.5)} ${N(x + 2.2)} ${N(y)} Z`, { w: 0.7, seed: 402 + i, fill: '#2b2950', wash: 'or', wa: 0.45 }); line(ctx, `M${N(x - 1.6)} ${N(y - 1)} L${N(x + 1.6)} ${N(y - 1)}`, 0.7, 1.4, 420 + i); }); } },
  { key: 'g:nuages', gom: 'nuages', z: 9, live: true, when: (h) => h.has('nuages'), box: [16, 168, 118, 240], draw(ctx) { // trois nuages de papier pendus à la guirlande
    [[34, 22, 0], [62, 36, 1], [98, 26, 2]].forEach(([x, len, i]) => { const y0 = qpt(...WIRE[0], clamp(x / 122, 0, 1))[1] + 1; const r = Math.sin(G.t * 0.5 + i * 1.9) * 0.09; ctx.save(); ctx.translate(x, y0); ctx.rotate(r);
      line(ctx, `M0 0 L0 ${len}`, 0.45, 0.6, 430 + i); const c = `M-11 ${len + 9} Q-14 ${len + 2} -7 ${len + 1} Q-5 ${len - 5} 1 ${len - 3} Q6 ${len - 6} 9 ${len} Q15 ${len + 1} 12 ${len + 9} Z`;
      obj(ctx, c, { w: 0.9, seed: 433 + i, fill: '#1f2254', wash: 'ciel', wa: 0.4 }); ctx.restore(); }); } },
  { key: 'ghost', z: 12, when: (h) => !h.has('soleil'), box: [56, 390, 110, 448], draw(ctx) { // la trace d'un cadre qui n'est plus là, un clou
    ctx.fillStyle = 'rgba(150,160,220,0.055)'; ctx.fillRect(60, 402, 46, 42); line(ctx, 'M60 402 L106 402 L106 444 L60 444 Z', 0.1, 0.6, 301); stroke(ctx, 'M83 395 l0.6 5', { w: 1.8, a: 0.75, double: false, halo: 0.5, seed: 302 }); } },
  { key: 'g:soleil', gom: 'soleil', z: 14, when: (h) => h.has('soleil'), box: [56, 396, 110, 450], draw(ctx) { // le soleil dessiné par l'enfant, scotché au mur
    ctx.save(); ctx.translate(83, 423); ctx.rotate(-0.05); obj(ctx, 'M-22 -20 L22 -21 L23 20 L-21 21 Z', { w: 1.1, seed: 310, fill: '#26264f', wash: 'or', wa: 0.16 });
    const col = tint('or', 40, 88, 64); stroke(ctx, circ(-2, -3, 7.5, 7, 311), { w: 1.5, color: col, double: false, halo: 0.6 });
    let r = ''; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2; r += `M${N(-2 + Math.cos(a) * 10)} ${N(-3 + Math.sin(a) * 10)} L${N(-2 + Math.cos(a) * 14)} ${N(-3 + Math.sin(a) * 14)} `; } stroke(ctx, r, { w: 1.2, color: col, double: false, halo: 0.4, seed: 312 });
    line(ctx, 'M-5 -4 l0 0.5 M1 -4 l0 0.5 M-5 -0.5 Q-2 2 1 -0.5', 0.9, 1, 313, col); line(ctx, 'M-18 15 Q-10 11 -2 15 Q6 18 18 13', 0.7, 1.2, 314, tint('sauge', 120, 40, 62));
    ctx.restore(); tape(ctx, 63, 404, -0.5); tape(ctx, 104, 403, 0.5); } },
  { key: 'g:ciel', gom: 'ciel', z: 16, when: (h) => h.has('ciel'), box: [22, 228, 128, 322], draw(ctx) { // la carte du ciel (astronaute, finalement)
    obj(ctx, 'M26 236 L122 234 L123 318 L27 319 Z', { w: 1.2, seed: 320, fill: '#0f1440', wash: 'ciel', wa: 0.14 }); line(ctx, 'M31 241 L117 239 L118 313 L32 314 Z', 0.3, 0.6, 321);
    line(ctx, 'M44 256 L58 268 L76 252 L92 272 L106 258 M58 268 L70 290 L96 300 M70 290 L52 300 M92 272 L84 284', 0.3, 0.6, 322);
    for (const [x, y] of STARMAP) line(ctx, `M${x - 2} ${y} L${x + 2} ${y} M${x} ${y - 2} L${x} ${y + 2}`, 0.85, 0.9, 323);
    stroke(ctx, 'M42 300 Q34 306 42 312 Q38 306 42 300 Z', { w: 0.9, a: 0.7, double: false, halo: 0 }); stroke(ctx, circ(108, 304, 3.2, 3.2, 324), { w: 0.8, a: 0.7, double: false, halo: 0 }); line(ctx, 'M102 306 Q108 300 115 303', 0.6, 0.7, 325);
    stroke(ctx, 'M74 233 l0 4 M74 233 l0 0', { w: 1.6, a: 0.7, double: false, halo: 0 }); } },
  { key: 'string', z: 18, when: (h) => ['chien', 'ami', 'rire', 'gateau'].some((k) => h.has(k)), box: [18, 460, 156, 494], draw(ctx) {
    line(ctx, `M${PH[0][0]} ${PH[0][1]} Q${PH[1][0]} ${PH[1][1]} ${PH[2][0]} ${PH[2][1]}`, 0.55, 0.8, 330); stroke(ctx, 'M22 466 l0 4 M150 468 l0 4', { w: 1.5, a: 0.7, double: false, halo: 0 }); } },
  { key: 'g:chien', gom: 'chien', z: 19, when: (h) => h.has('chien'), box: [24, 466, 52, 506], draw(ctx) { photo(ctx, 0.14, -0.1, 20, 24, 'or', 340, (c) => { // Cookie, ses grandes oreilles
    obj(c, circ(0, 14, 5.4, 5, 341), { w: 0.8, fill: '#3a3058', wash: 'peche', wa: 0.6 }); line(c, 'M-4.5 10.5 Q-9 12 -7.5 18.5 M4.5 10.5 Q9 12 7.5 18.5', 0.85, 1.1, 342); line(c, 'M-2 13 l0 0.4 M2 13 l0 0.4 M-0.8 16 L0.8 16', 0.9, 1, 343); }); } },
  { key: 'g:ami', gom: 'ami', z: 19, when: (h) => h.has('ami'), box: [56, 474, 96, 504], draw(ctx) { photo(ctx, 0.38, 0.06, 26, 18, 'rose', 350, (c) => { // la carte de Nélya
    obj(c, 'M4 5 L10 5 L10 11 L4 11 Z', { w: 0.6, seed: 351, fill: '#2a2450', wash: 'ciel', wa: 0.5 }); line(c, 'M-10 8 L1 8 M-10 11.5 L0 11.5 M-10 15 L-3 15', 0.45, 0.6, 352);
    fill(c, 'M7 14.5 Q5 12.6 6.2 12 Q7 11.7 7 12.6 Q7 11.7 7.8 12 Q9 12.6 7 14.5 Z', tint('rose', 348, 70, 72), 0.9, 353, 0); }); } },
  { key: 'g:rire', gom: 'rire', z: 19, when: (h) => h.has('rire'), box: [80, 476, 104, 512], draw(ctx) { photo(ctx, 0.62, -0.05, 22, 24, 'peche', 360, (c) => { // lui et Nélya, qui rient
    for (const [x, k] of [[-4.5, 0], [5, 1]]) { obj(c, circ(x, 15, 4.4, 4.1, 361 + k), { w: 0.7, fill: '#3a3058', wash: 'peche', wa: 0.7 }); line(c, `M${x - 2} 15.5 Q${x} 18 ${x + 2} 15.5`, 0.85, 0.7, 363 + k); }
    line(c, 'M-4.5 11 L-6.5 8 M-4.5 11 L-2.5 8', 0.8, 0.9, 365, tint('sauge', 120, 40, 62)); stroke(c, circ(6.5, 10.4, 1.6, 1.6, 366), { w: 0.8, color: tint('rose', 348, 70, 76), double: false, halo: 0 }); }); } },
  { key: 'g:gateau', gom: 'gateau', z: 19, when: (h) => h.has('gateau'), box: [108, 470, 136, 504], draw(ctx) { photo(ctx, 0.86, 0.09, 18, 21, 'rose', 370, (c) => { // le mot du voisin : merci, un cœur, une part de gâteau
    fill(c, 'M0 12 Q-4.5 8 -2.8 6.5 Q-1 5.4 0 7.2 Q1 5.4 2.8 6.5 Q4.5 8 0 12 Z', tint('rose', 350, 72, 70), 0.9, 371, 0); line(c, 'M-4 16 L4 14 L4 18 L-4 18 Z', 0.7, 0.7, 372); }); } },
  { key: 'g:danse', gom: 'danse', z: 20, when: (h) => h.has('danse'), box: [358, 270, 398, 322], draw(ctx) { // un vinyle pendu au mur
    line(ctx, 'M378 276 L370 284 M378 276 L386 284', 0.5, 0.7, 380); stroke(ctx, 'M378 274 l0 3', { w: 1.6, a: 0.7, double: false, halo: 0 });
    obj(ctx, circ(378, 300, 17, 17, 381, 0.015), { w: 1.2, fill: '#0b0b20' }); for (const r of [13.5, 10.5]) line(ctx, circ(378, 300, r, r, 382 + r, 0.01), 0.22, 0.6, 383);
    obj(ctx, circ(378, 300, 5.5, 5.5, 384), { w: 0.8, fill: '#2a2450', wash: 'rose', wa: 0.75 }); fill(ctx, circ(378, 300, 0.9, 0.9, 385), NIGHT, 1, 385, 0); line(ctx, 'M368 290 Q372 286 377 285', 0.5, 0.9, 386); } },
  { key: 'g:couchant', gom: 'couchant', z: 20, when: (h) => h.has('couchant'), box: [352, 462, 400, 516], draw(ctx) { // une petite aquarelle du ciel du soir
    obj(ctx, 'M356 466 L396 465 L397 512 L357 513 Z', { w: 1.2, seed: 390, fill: '#1a1840' }); ctx.save(); ctx.beginPath(); ctx.rect(360, 469, 33, 40); ctx.clip();
    const c = G.color.rose || 0; [[312, 60, 62], [340, 66, 68], [16, 78, 70], [40, 85, 74]].forEach(([h, s, l], i) => { ctx.globalAlpha = 0.25 + 0.4 * c; ctx.fillStyle = `hsl(${h},${s}%,${l}%)`; ctx.fillRect(360, 469 + i * 8, 33, 9); });
    ctx.globalAlpha = 0.5 + 0.4 * c; ctx.fillStyle = '#ffe6a8'; ctx.beginPath(); ctx.arc(376, 501, 6, Math.PI, 0); ctx.fill(); ctx.globalAlpha = 1; ctx.restore();
    fill(ctx, 'M360 509 L360 500 Q368 494 376 501 Q384 496 393 502 L393 509 Z', '#1a1840', 1, 391, 0.3); line(ctx, 'M360 500 Q368 494 376 501 Q384 496 393 502', 0.6, 0.8, 392); line(ctx, 'M360 469 L393 469 L393 509 L360 509 Z', 0.4, 0.6, 393); } },
  { key: 'photos2', z: 21, when: (h, n) => n >= 15, box: [10, 324, 148, 388], draw(ctx) { // une seconde ficelle de photos : la petite fille et ses bulles, Mme Rose et ses oranges, un nuage-mouton
    line(ctx, `M${PH2[0][0]} ${PH2[0][1]} Q${PH2[1][0]} ${PH2[1][1]} ${PH2[2][0]} ${PH2[2][1]}`, 0.55, 0.8, 570); stroke(ctx, 'M20 332 l0 4 M132 334 l0 4', { w: 1.5, a: 0.7, double: false, halo: 0 });
    photo(ctx, 0.17, -0.09, 22, 23, 'ciel', 571, (c) => { obj(c, circ(-3, 16, 3.6, 3.4, 572), { w: 0.7, fill: '#3a3058', wash: 'peche', wa: 0.7 }); line(c, 'M-6.6 14 Q-8 11 -5.2 11.2 M0.6 14 Q2 11 -0.8 11.2', 0.7, 0.8, 573, tint('rose', 348, 62, 70));
      for (const [x, y, r] of [[5, 9.5, 2.7], [7.6, 15, 1.7], [3.4, 5.6, 1.3]]) stroke(c, circ(x, y, r, r, 574), { w: 0.6, color: tint('ciel', 190, 70, 84), double: false, halo: 0 }); }, ph2At);
    photo(ctx, 0.5, 0.07, 24, 20, 'peche', 575, (c) => { [[-5, 14.5], [0, 15.5], [5, 14.5], [-2.5, 11], [2.5, 11]].forEach(([x, y], i) => obj(c, circ(x, y, 2.6, 2.5, 576 + i), { w: 0.5, fill: '#3a2a3e', wash: 'peche', wa: 0.95 })); line(c, 'M2.5 8.6 Q4.5 6.6 6.5 7.6', 0.7, 0.6, 581, tint('sauge', 120, 45, 60)); }, ph2At);
    photo(ctx, 0.83, -0.05, 22, 22, 'ciel', 582, (c) => { obj(c, 'M-7 15 Q-9.5 10.5 -5 9.5 Q-4 5.5 0 6.5 Q4 4.5 6 8.5 Q10.5 9.5 8 14.5 Q4 17.5 0 15.5 Q-4 17.5 -7 15 Z', { w: 0.6, seed: 583, fill: '#2a3060', wash: 'ciel', wa: 0.55 }); line(c, 'M-4 16.5 l0 2.6 M3 16.5 l0 2.6 M7.5 10 l2.6 -0.6 M5.6 10.6 l0 0.3', 0.75, 0.7, 584); }, ph2At); } },
  { key: 'shelf', z: 22, when: (h, n) => n >= 10, box: [342, 348, 404, 402], draw(ctx) { // une petite étagère : des livres, le sachet de graines de Nélya
    obj(ctx, 'M346 388 L402 388 L402 393 L346 393 Z', { w: 1.1, seed: 540, fill: '#2a2450', wash: 'peche', wa: 0.32 }); line(ctx, 'M353 393 L355 399 M394 393 L392 399', 0.6, 1, 541);
    [[350, 6, 26, 'ciel'], [357, 5, 22, 'rose'], [363, 7, 29, 'or'], [371, 5, 20, 'sauge']].forEach(([x, w, hh, key], i) => { obj(ctx, `M${x} 388 L${x} ${388 - hh} L${x + w} ${388 - hh} L${x + w} 388 Z`, { w: 0.8, seed: 542 + i, fill: '#262250', wash: key, wa: 0.5 }); line(ctx, `M${x + 1.5} ${388 - hh + 4} L${x + w - 1.5} ${388 - hh + 4}`, 0.35, 0.5, 546 + i); });
    obj(ctx, 'M377 388 L382 367 L387 368.5 L382.5 388 Z', { w: 0.7, seed: 550, fill: '#262250', wash: 'peche', wa: 0.45 }); // un livre penché
    obj(ctx, 'M387 388 L387 373 L399 373 L399 388 Z', { w: 0.8, seed: 551, fill: '#2a2852', wash: 'sauge', wa: 0.4 }); line(ctx, 'M393 384 L393 378 M393 380 Q396 377 397 379 Q395 381 393 380', 0.75, 0.7, 552, tint('sauge', 120, 45, 62)); } },
  { key: 'hang', z: 24, when: (h, n) => n >= 10, box: [338, 124, 404, 280], draw(ctx, R) { // une plante suspendue dans un macramé ; elle fleurit plus tard
    stroke(ctx, 'M372 128 l0 4', { w: 1.6, a: 0.7, double: false, halo: 0 });
    line(ctx, 'M372 132 L358 213 M372 132 L372 213 M372 132 L386 213 M362 192 L372 199 L382 192 M360 203 L372 208 L384 203', 0.5, 0.7, 553);
    for (const [a, l, sd] of [[-1.9, 16, 0], [-1.5, 19, 1], [-1.15, 15, 2]]) { const tx = 372 + Math.cos(a) * l, ty = 214 + Math.sin(a) * l; obj(ctx, `M372 214 Q${N(372 + Math.cos(a) * l * 0.5 - 4)} ${N(214 + Math.sin(a) * l * 0.5)} ${N(tx)} ${N(ty)} Q${N(372 + Math.cos(a) * l * 0.5 + 4)} ${N(214 + Math.sin(a) * l * 0.5 + 1)} 372 214 Z`, { w: 0.8, seed: 554 + sd, fill: '#0f1a38', wash: 'sauge', wa: 0.6 }); }
    obj(ctx, 'M356 212 L388 212 L384 231 Q372 235 360 231 Z', { w: 1.1, seed: 558, fill: '#2c2652', wash: 'peche', wa: 0.5 }); line(ctx, 'M358 219 L386 219', 0.35, 0.6, 559);
    const fl = (R?.n ?? 0) >= 13;
    [[361, 38, -1], [367, 54, -0.4], [377, 46, 0.6], [384, 30, 1.1]].forEach(([x0, len, sd], v) => { let d = `M${x0} 226 `; const pts = []; for (let k = 1; k <= Math.floor(len / 8); k++) { const u = (k * 8) / len; const x = x0 + sd * 9 * u * u, y = 226 + k * 8; d += `L${N(x)} ${N(y)} `; pts.push([x, y]); }
      line(ctx, d, 0.5, 0.7, 560 + v, tint('sauge', 120, 35, 58)); pts.forEach(([x, y], k) => { const sdd = k % 2 ? 1 : -1; obj(ctx, circ(x + sdd * 3.4, y - 1, 3.3, 2.1, 564 + v * 9 + k, 0.05, 12), { w: 0.6, fill: '#0f1a38', wash: 'sauge', wa: 0.65 });
        if (fl && (k + v) % 3 === 1) { const hh = [346, 320, 30][(k + v) % 3]; fill(ctx, circ(x - sdd * 2.6, y + 2, 2.2, 2.2, 600 + v * 9 + k), `hsl(${hh},70%,80%)`, 0.85, 600 + k, 0); fill(ctx, circ(x - sdd * 2.6, y + 2, 0.8, 0.8, 640 + k), '#ffe3a0', 0.9, 640 + k, 0); } }); }); } },
  { key: 'lights2', z: 26, when: (h, n) => n >= 14, box: [26, 504, 186, 556], draw(ctx) { // une seconde guirlande, drapée au-dessus du lit
    line(ctx, `M${WIRE2[0][0]} ${WIRE2[0][1]} Q${WIRE2[1][0]} ${WIRE2[1][1]} ${WIRE2[2][0]} ${WIRE2[2][1]}`, 0.5, 0.7, 690); stroke(ctx, 'M34 511 l0 4 M176 513 l0 4', { w: 1.5, a: 0.7, double: false, halo: 0 });
    BULBS2.forEach(([x, y], i) => obj(ctx, circ(x, y + 2.6, 2.3, 2.7, 691 + i), { w: 0.6, fill: '#3a3050', wash: 'or', wa: 0.6 })); } },
  // --- la fenêtre (cadre et rebord) ---
  { key: 'frame', z: 30, when: () => true, box: [150, 230, 350, 446], draw(ctx) {
    const [x0, y0, x1, y1] = ROOM.win; ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = '#060a20'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1 - 6, y0 + 6); ctx.lineTo(x0 + 6, y0 + 6); ctx.lineTo(x0 + 6, y1 - 4); ctx.lineTo(x0, y1); ctx.closePath(); ctx.fill(); ctx.restore();
    const fr = `M${x0} ${y0} L${x1} ${y0} L${x1} ${y1} L${x0} ${y1} Z`; stroke(ctx, fr, { w: 1.6, seed: 31 }); stroke(ctx, `M${x0 + 6} ${y1 - 4} L${x0 + 6} ${y0 + 6} L${x1 - 6} ${y0 + 6}`, { w: 0.8, a: 0.35, double: false, seed: 34 });
    const mx = (x0 + x1) / 2, my = y0 + (y1 - y0) * 0.45; stroke(ctx, `M${mx} ${y0} L${mx} ${y1} M${x0} ${my} L${x1} ${my}`, { w: 1.2, seed: 32 });
    obj(ctx, `M${x0 - 12} ${y1 + 4} L${x1 + 12} ${y1 + 4} L${x1 + 8} ${y1 + 12} L${x0 - 8} ${y1 + 12} Z`, { w: 1.2, seed: 33, fill: '#1d1b40' }); } },
  { key: 'g:pluie', gom: 'pluie', z: 32, when: (h) => h.has('pluie'), box: [174, 398, 204, 436], draw(ctx) { // un bocal de pluie sur le rebord
    const jar = 'M180 434 L180 415 Q180 411 184 411 L194 411 Q198 411 198 415 L198 434 Z'; fill(ctx, jar, '#1a2a5a', 0.55, 410, 0.3);
    ctx.save(); ctx.clip(new Path2D(jar)); ctx.fillStyle = `hsla(200,${N(30 + 40 * (G.color.ciel || 0))}%,62%,0.35)`; ctx.fillRect(178, 421, 24, 14); ctx.restore();
    stroke(ctx, jar, { w: 1, seed: 411, a: 0.9 }); line(ctx, 'M183 424 Q190 422 196 424', 0.5, 0.6, 412, tint('ciel', 200, 60, 80)); line(ctx, 'M187 414 l0 3 M192 416 l0 3 M189 418 l0 2', 0.5, 0.7, 413, tint('ciel', 200, 60, 82));
    obj(ctx, 'M178 411 L200 411 L199 406 L179 406 Z', { w: 0.9, seed: 414, fill: '#283058', wash: 'ciel', wa: 0.5 }); line(ctx, 'M182 410 L196 410', 0.5, 1.4, 415); line(ctx, 'M183 427 L183 416', 0.35, 1.2, 416, '#e8f0ff'); } },
  { key: 'g:bulles', gom: 'bulles', z: 33, when: (h) => h.has('bulles'), box: [204, 392, 226, 436], draw(ctx) { // le flacon à bulles et son anneau
    obj(ctx, 'M209 434 L209 419 Q209 415 212 415 L216 415 Q219 415 219 419 L219 434 Z', { w: 0.9, seed: 420, fill: '#272452', wash: 'rose', wa: 0.45 }); obj(ctx, 'M210 415 L218 415 L218 411 L210 411 Z', { w: 0.8, seed: 421, wash: 'ciel', wa: 0.4 });
    line(ctx, 'M214 411 L215 401', 0.8, 0.9, 422); stroke(ctx, circ(215.5, 397, 4, 4, 423), { w: 0.9, a: 0.85, double: false, halo: 0.5 }); } },
  { key: 'g:pousse', gom: 'pousse', z: 34, when: (h) => h.has('pousse'), box: [248, 392, 280, 436], draw(ctx, R) { // la pousse du jour gris, dans son petit pot
    const g = clamp(((R?.n ?? 10) - 9) / 6, 0.35, 1); obj(ctx, 'M254 434 L252 422 L272 422 L270 434 Z', { w: 1, seed: 430, wash: 'peche', wa: 0.45 }); line(ctx, 'M251 422 L273 422 L273 425 L251 425', 0.6, 0.9, 431);
    const top = 422 - 14 * g; line(ctx, `M262 422 Q261 ${N(422 - 7 * g)} 262.5 ${N(top)}`, 0.8, 1, 432, tint('sauge', 120, 45, 62));
    for (const sd of [-1, 1]) obj(ctx, `M262.5 ${N(top + 1)} Q${N(262.5 + sd * 4 * g)} ${N(top - 5 * g)} ${N(262.5 + sd * 9 * g)} ${N(top - 2 * g)} Q${N(262.5 + sd * 5 * g)} ${N(top + 3)} 262.5 ${N(top + 1)} Z`, { w: 0.8, seed: 433 + sd, wash: 'sauge', wa: 0.7 });
    line(ctx, 'M268 424 L269 413 L275 413 L274 424', 0.55, 0.7, 436); } },
  // --- le lit, les coussins, la table de nuit ---
  { key: 'bed', z: 40, when: () => true, box: [30, 520, 346, 662], draw(ctx, R) { bed(ctx, { decor: false, wash: R && R.n >= 4 ? 'peche' : undefined }); } },
  { key: 'throw', z: 42, when: (h, n) => n >= 8, box: [16, 512, 80, 566], draw(ctx) { // un plaid tricoté, jeté sur la tête de lit
    const d = 'M24 548 Q22 530 32 524 Q46 517 60 524 Q72 530 74 552 Q69 557 65 551 Q61 558 57 551 Q53 546 52 538 Q46 533 40 538 Q38 548 35 553 Q31 558 28 552 Q25 556 24 548 Z';
    obj(ctx, d, { w: 1.2, seed: 520, fill: '#3a2c62', wash: 'rose', wa: 0.55 });
    ctx.save(); ctx.clip(new Path2D(d)); let ch = ''; for (let y = 524; y < 560; y += 7) ch += `M18 ${y} L25 ${y + 3.5} L32 ${y} L39 ${y + 3.5} L46 ${y} L53 ${y + 3.5} L60 ${y} L67 ${y + 3.5} L74 ${y} `; line(ctx, ch, 0.32, 0.7, 521, tint('peche', 22, 70, 82)); ctx.restore();
    line(ctx, 'M26 553 l-1 6 M33 556 l0 6 M60 554 l0 6 M67 555 l0 6 M72 553 l1 6', 0.55, 0.8, 522); } },
  { key: 'cush1', z: 44, when: (h, n) => n >= 4, box: [44, 540, 104, 606], draw(ctx) { // un coussin contre la tête de lit
    obj(ctx, 'M52 604 Q47 566 58 553 Q76 545 95 553 Q101 572 97 606 Z', { w: 1.2, seed: 440, fill: '#2a2450', wash: 'peche', wa: 0.32 }); line(ctx, 'M66 572 L82 586 M82 572 L66 586', 0.35, 0.8, 441); } },
  { key: 'cush2', z: 45, when: (h, n) => n >= 10, box: [70, 556, 120, 610], draw(ctx) {
    obj(ctx, 'M78 606 Q74 582 84 571 Q99 565 112 574 Q117 590 112 607 Z', { w: 1.1, seed: 445, fill: '#24284e', wash: 'sauge', wa: 0.36 }); for (let i = 0; i < 6; i++) fill(ctx, circ(86 + (i % 3) * 9, 580 + Math.floor(i / 3) * 10, 1.2, 1.2, 446 + i), '#f3d5a9', 0.35, 446 + i, 0); } },
  { key: 'cush3', z: 46, when: (h, n) => n >= 14, box: [144, 572, 190, 614], draw(ctx) { // un petit coussin rond, brodé d'un cœur
    obj(ctx, circ(166, 594, 19, 16.5, 530, 0.04), { w: 1.1, fill: '#2e2a58', wash: 'peche', wa: 0.55 }); line(ctx, circ(166, 594, 13, 11, 531, 0.03), 0.3, 0.6, 531);
    fill(ctx, 'M166 600 Q158 593 161 589 Q164 586 166 590 Q168 586 171 589 Q174 593 166 600 Z', tint('rose', 348, 72, 74), 0.9, 532, 0); } },
  { key: 'stand', z: 50, when: () => true, box: [340, 560, 400, 662], draw(ctx) { nightstand(ctx); } },
  { key: 'lamp', z: 52, when: (h, n) => n >= 2, box: [344, 536, 384, 604], draw(ctx, R) { // la lampe de chevet (l'abat-jour se brode plus tard)
    stroke(ctx, 'M372 600 L372 568', { w: 1.3, seed: 450 }); obj(ctx, 'M363 602 Q372 597 381 602 Z', { w: 1.1, seed: 451 });
    obj(ctx, 'M357 568 L387 568 L380 543 L364 543 Z', { w: 1.3, seed: 452, fill: '#2c2850', wash: 'or', wa: 0.38 });
    if (R && R.n >= 9) for (let i = 0; i < 5; i++) fill(ctx, circ(363 + i * 4.6, 561 - (i % 2) * 6, 1.1, 1.1, 453 + i), '#f3d5a9', 0.4, 453 + i, 0); } },
  { key: 'g:cafe', gom: 'cafe', z: 53, when: (h) => h.has('cafe'), box: [340, 584, 364, 604], draw(ctx) { // la belle tasse du premier café
    ctx.save(); ctx.translate(-36, 0); obj(ctx, 'M382 589 L394 589 L393 601 Q388 603.5 383 601 Z', { w: 1, seed: 460, fill: '#2a2450', wash: 'peche', wa: 0.5 }); line(ctx, 'M394 592 Q398.5 593 397.5 597 Q396.5 599.5 393.5 599', 0.8, 1, 461);
    fill(ctx, 'M388 597.5 Q385.5 595.5 386.4 594.6 Q387.3 594 388 595 Q388.7 594 389.6 594.6 Q390.5 595.5 388 597.5 Z', tint('rose', 348, 70, 72), 0.85, 462, 0); ctx.restore(); } },
  // --- le sol ---
  { key: 'rug', z: 60, when: (h, n) => n >= 6, box: [40, 712, 390, 788], draw(ctx) { // un grand tapis rond, tressé, épais et moelleux
    const cx = 214, cy = 748;
    obj(ctx, circ(cx, cy + 3.5, 160, 28, 470, 0.012, 48), { w: 1.3, fill: '#241e48', wash: 'peche', wa: 0.22 }); // son épaisseur
    obj(ctx, circ(cx, cy, 158, 26, 474, 0.012, 48), { w: 1.2, fill: '#2e2758', wash: 'rose', wa: 0.32 });
    for (const [rx, ry, sd] of [[136, 22, 471], [112, 18, 472], [86, 14, 475], [58, 9.5, 477]]) line(ctx, circ(cx, cy, rx, ry, sd, 0.012, 40), 0.3, 0.8, sd);
    let tw = ''; for (let i = 0; i < 52; i++) { const a = (i / 52) * TAU; tw += `M${N(cx + Math.cos(a) * 147 - 2)} ${N(cy + Math.sin(a) * 24 - 1)} l4 2 `; } line(ctx, tw, 0.22, 0.6, 476); // le tressage
    let fr = ''; for (const sd of [-1, 1]) for (let i = -3; i <= 3; i++) fr += `M${N(cx + sd * 158)} ${N(cy + i * 4)} l${sd * 7} ${N(i * 1.1)} `; line(ctx, fr, 0.5, 0.8, 473); } },
  { key: 'rug2', z: 60.5, when: (h, n) => n >= 12, box: [40, 712, 390, 788], draw(ctx) { // le tapis se couvre d'anneaux de couleur, et de pompons
    const cx = 214, cy = 748; const c = 0.45 + 0.55 * (G.color.rose || 0);
    [[150, 24.5, 346, 66, 74], [128, 21, 22, 78, 74], [104, 17, 44, 78, 72], [80, 13, 150, 36, 66], [56, 9, 200, 56, 72], [30, 5, 280, 46, 76]].forEach(([rx, ry, hh, sa, l], i) => {
      const d = circ(cx, cy, rx, ry, 480 + i, 0.014, 40); fill(ctx, d, `hsl(${hh},${sa}%,${l}%)`, 0.07 + 0.13 * c, 480 + i, 0.5); line(ctx, d, 0.2, 0.7, 490 + i); });
    for (let i = 0; i < 13; i++) { const a = Math.PI * (0.06 + i * 0.068); fill(ctx, circ(cx + Math.cos(a) * 157, cy + Math.sin(a) * 26 + 2.5, 2.5, 2.3, 496 + i), `hsl(${[346, 22, 44, 150][i % 4]},70%,76%)`, 0.3 + 0.4 * c, 496 + i, 0); } } },
  { key: 'box3', z: 61, when: (h, n) => n < 2, box: [160, 674, 250, 754], draw(ctx) { // un carton ouvert, pas encore vidé
    box(ctx, 176, 752, 46, 34, 12, 480, { open: true }); fill(ctx, 'M176 718 L188 709 L234 709 L222 718 Z', '#0d0c22', 1, 483, 0.5);
    obj(ctx, 'M176 718 L163 703 L176 697 L188 709', { w: 1, seed: 484, fill: '#2a2752' }); obj(ctx, 'M222 718 L240 707 L246 714 L234 709', { w: 1, seed: 485, fill: '#2a2752' });
    obj(ctx, 'M196 713 L203 684 L209 685 L204 713 Z', { w: 0.9, seed: 486, fill: '#1c1c44', wash: 'ciel', wa: 0.2 }); line(ctx, 'M203 684 Q206 680 209 685', 0.6, 0.8, 487); } },
  { key: 'clothes', z: 62, when: (h, n) => n < 3, box: [226, 690, 330, 730], draw(ctx) { // des vêtements en tas, une chaussette
    obj(ctx, 'M232 722 Q235 704 252 702 Q262 693 277 699 Q295 701 299 718 Q270 727 232 722 Z', { w: 1.2, seed: 490, fill: '#24224a', wash: 'ciel', wa: 0.14 }); line(ctx, 'M244 712 Q258 706 270 712 M262 701 Q268 710 286 708', 0.35, 0.8, 491);
    obj(ctx, 'M306 722 L306 712 Q306 709 309 709 L313 709 L313 717 Q320 717 321 721 Q320 724 314 724 L308 724 Q306 724 306 722 Z', { w: 0.9, seed: 492, fill: '#28264e' }); } },
  { key: 'catlive', z: 64, live: true, when: (h) => h.has('chat'), box: [208, 672, 318, 740], draw(ctx, room) { // le chat dans son panier : en miche, il cligne, bâille, remue une oreille ; le devant du rebord repasse par-dessus lui
    const S = G.scene; if (S && (S.sl?.cat || S.cat)) return; // quand le chat est sur le lit (ou ailleurs), le panier est vide
    const c = room.bCat || (room.bCat = Object.assign(new Cat('loaf', { dir: -1, purr: 0.15 }), { life: true })); if (room.bT !== G.t) { room.bT = G.t; c.update(Math.min(0.05, G.dt || 0.016)); }
    c.draw(ctx, 266, 719, 0.3, { local: 1 });
    obj(ctx, 'M216 716 Q214 734 262 736 Q310 734 308 716 Q306 726 262 727 Q218 726 216 716 Z', { w: 1.3, seed: 502, fill: '#463468', wash: 'peche', wa: 0.65 }); } },
  { key: 'g:chat', gom: 'chat', z: 63, when: (h) => h.has('chat'), box: [194, 680, 344, 744], draw(ctx) { // le panier du chat : un coussin rond à gros rebord, un petit plaid, sa pelote, une souris en tissu
    obj(ctx, 'M220 718 Q216 696 240 691 Q262 686 284 691 Q308 696 304 718 Z', { w: 1.3, seed: 500, fill: '#3a2e60', wash: 'peche', wa: 0.55 }); // le rebord, derrière
    fill(ctx, circ(262, 712, 34, 9, 501, 0.02), '#191434', 0.85, 501, 0.4); // le creux
    obj(ctx, 'M236 713 Q246 703 268 705 Q282 707 290 714 Q264 719 236 713 Z', { w: 0.8, seed: 505, fill: '#2c2454', wash: 'rose', wa: 0.55 }); line(ctx, 'M246 708 L252 712 M258 706 L262 711 M270 707 L273 712', 0.3, 0.6, 506);
    obj(ctx, 'M216 716 Q214 734 262 736 Q310 734 308 716 Q306 726 262 727 Q218 726 216 716 Z', { w: 1.3, seed: 502, fill: '#463468', wash: 'peche', wa: 0.65 }); // le rebord avant, rebondi
    let st = ''; for (let i = 0; i < 13; i++) { const u = i / 12; st += `M${N(lerp(224, 298, u))} ${N(729.5 + Math.sin(u * Math.PI) * 3)} l3 0 `; } line(ctx, st, 0.35, 0.7, 503); // une couture
    obj(ctx, circ(322, 729, 7, 6.6, 507), { w: 0.9, fill: '#2a2450', wash: 'rose', wa: 0.7 }); line(ctx, 'M316 726 Q322 722 328 727 M316 731 Q322 727 328 732 M329 732 Q336 737 342 733', 0.5, 0.6, 508); // la pelote
    obj(ctx, 'M200 738 Q200 730 208 730 Q215 731 215 738 Z', { w: 0.8, seed: 509, fill: '#2a2852', wash: 'ciel', wa: 0.5 }); line(ctx, 'M200 737 Q194 739 195 733 M211 730 l1 -3 M213.5 734 l0 0.3', 0.55, 0.7, 510); } }, // la souris en tissu
  { key: 'g:flaque', gom: 'flaque', z: 63, when: (h) => h.has('flaque'), box: [318, 670, 366, 716], draw(ctx) { // les bottes jaunes
    for (const [dx, dy, s] of [[12, -3, 504], [0, 0, 506]]) { const x = 324 + dx, y = 712 + dy;
      obj(ctx, `M${x} ${y} L${x} ${y - 26} Q${x} ${y - 28} ${x + 2} ${y - 28} L${x + 11} ${y - 28} Q${x + 13} ${y - 28} ${x + 13} ${y - 26} L${x + 13} ${y - 10} Q${x + 21} ${y - 10} ${x + 23} ${y - 4} L${x + 23} ${y} Z`, { w: 1.1, seed: s, fill: '#2a2740', wash: 'or', wa: 0.7 });
      line(ctx, `M${x} ${y - 2.5} L${x + 23} ${y - 2.5} M${x} ${y - 23} L${x + 13} ${y - 23}`, 0.45, 0.8, s + 1); } } },
  { key: 'box1', z: 64, when: (h, n) => n < 8, box: [56, 676, 176, 752], draw(ctx) { box(ctx, 64, 748, 86, 48, 16, 510); line(ctx, 'M84 732 l0 -10 m-3 3 l3 -3 l3 3 M96 732 l0 -10 m-3 3 l3 -3 l3 3', 0.4, 0.8, 513); } },
  { key: 'crate', z: 64, when: (h, n) => n >= 8, box: [52, 672, 176, 752], draw(ctx) { // le dernier carton, retourné : une petite table, une nappe
    box(ctx, 64, 748, 86, 48, 16, 515, { open: true }); obj(ctx, 'M58 708 Q57 692 70 688 L80 684 L170 684 Q174 690 168 708 Q160 714 152 707 Q142 715 130 707 Q118 715 106 707 Q94 715 82 707 Q70 714 58 708 Z', { w: 1.2, seed: 518, fill: '#2a2450', wash: 'rose', wa: 0.3 });
    for (let i = 0; i < 7; i++) fill(ctx, circ(76 + i * 13, 700 + (i % 2) * 3, 1.3, 1.3, 519 + i), '#f3d5a9', 0.35, 519 + i, 0); } },
  { key: 'box2', z: 65, when: (h, n) => n < 5, box: [70, 640, 156, 700], draw(ctx) { box(ctx, 78, 698, 56, 34, 12, 525); } },
  { key: 'g:oranges', gom: 'oranges', z: 67, when: (h) => h.has('oranges'), box: [84, 662, 138, 698], draw(ctx) { // les oranges de Mme Rose, dans un bol
    for (const [x, y, s] of [[101, 679, 530], [121, 680, 531], [111, 675, 532]]) { obj(ctx, circ(x, y, 6.2, 6, s), { w: 0.9, fill: '#3a2a3e', wash: 'peche', wa: 0.85 }); wash(ctx, circ(x, y, 6.2, 6, s), 'or', 0.3); }
    line(ctx, 'M111 669 Q115 665 119 667 Q116 670 111 669', 0.8, 0.9, 533, tint('sauge', 120, 45, 60));
    obj(ctx, 'M90 684 Q92 694 110 696 Q128 694 130 684 Z', { w: 1.1, seed: 534, fill: '#24284e', wash: 'ciel', wa: 0.3 }); } },
  { key: 'vase', z: 68, when: (h, n) => n >= 11, box: [140, 628, 184, 690], draw(ctx) { // un petit vase de fleurs, sur la table
    line(ctx, 'M160 666 Q156 654 150 643 M160 666 Q161 652 162 638 M160 666 Q166 656 173 647', 0.6, 0.8, 611, tint('sauge', 120, 40, 60));
    [[150, 643, 346], [162, 638, 44], [173, 647, 290]].forEach(([x, y, hh], i) => { for (let q = 0; q < 5; q++) { const an = (q / 5) * TAU + i; fill(ctx, circ(x + Math.cos(an) * 2.6, y + Math.sin(an) * 2.6, 2.1, 2.1, 612 + i * 5 + q), tint('rose', hh, 70, 80), 0.9, 612 + q, 0); } fill(ctx, circ(x, y, 1.2, 1.2, 630 + i), '#ffe3a0', 0.95, 630 + i, 0); });
    obj(ctx, 'M155 686 Q149 678 153 670 L156 664 L164 664 L167 670 Q171 678 165 686 Z', { w: 0.9, seed: 610, fill: '#283058', wash: 'ciel', wa: 0.55 }); line(ctx, 'M155 675 Q160 677 166 675', 0.3, 0.6, 633); } },
  { key: 'pouf', z: 70, when: (h, n) => n >= 15, box: [54, 764, 170, 838], draw(ctx) { // un pouf tricoté, au premier plan
    obj(ctx, 'M66 800 Q64 776 112 772 Q160 776 158 800 Q160 828 112 832 Q64 828 66 800 Z', { w: 1.3, seed: 590, fill: '#3a2c5e', wash: 'peche', wa: 0.55 });
    line(ctx, circ(112, 784, 40, 8, 591, 0.02), 0.32, 0.8, 591);
    let k = ''; for (let i = 0; i < 9; i++) { const x = 76 + i * 9; k += `M${x} ${N(791 + Math.abs(i - 4) * 0.6)} Q${x + 3} 807 ${x} ${N(825 - Math.abs(i - 4) * 0.8)} `; } line(ctx, k, 0.3, 0.7, 592, tint('peche', 22, 70, 84)); } },
  { key: 'books', z: 71, when: (h, n) => n >= 15, box: [304, 756, 398, 830], draw(ctx) { // une pile de livres par terre, une tasse de thé posée dessus
    [[316, 822, 66, 9, 'ciel', 0.02], [321, 813, 58, 9, 'rose', -0.03], [314, 804, 62, 9, 'or', 0.025], [323, 795, 52, 8, 'sauge', -0.02]].forEach(([x, y, w, hh, key, r], i) => { ctx.save(); ctx.translate(x + w / 2, y); ctx.rotate(r);
      obj(ctx, `M${-w / 2} 0 L${w / 2} 0 L${w / 2} ${-hh} L${-w / 2} ${-hh} Z`, { w: 0.9, seed: 650 + i, fill: '#2a2652', wash: key, wa: 0.5 }); line(ctx, `M${-w / 2 + 4} ${-hh / 2} L${w / 2 - 8} ${-hh / 2} M${w / 2 - 4} ${-hh + 1.5} L${w / 2 - 4} -1.5`, 0.3, 0.6, 654 + i); ctx.restore(); });
    obj(ctx, 'M340 786 L340 772 L355 772 L355 786 Q347.5 789 340 786 Z', { w: 0.9, seed: 660, fill: '#2c2652', wash: 'peche', wa: 0.55 }); line(ctx, 'M355 775 Q360 776 359.5 780 Q359 783 355 783', 0.7, 0.9, 661);
    fill(ctx, 'M347.5 782 Q345 780 345.8 779 Q346.7 778.4 347.5 779.4 Q348.3 778.4 349.2 779 Q350 780 347.5 782 Z', tint('rose', 348, 70, 74), 0.85, 662, 0); } },
];
const TRK = {}; for (const t of TR) TRK[t.key] = t;
/** Les traces présentes pour un ensemble de gommettes (pur : sert aussi à préparer les sauvegardes de test). */
export function roomKeys(ids) { const h = new Set(ids); const n = h.size; return TR.filter((t) => t.when(h, n)).map((t) => t.key); }
const overlap = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

// ---------- La chambre ----------
export class Room {
  /** o.time : 'rain' | 'morning' | 'dusk' | 'night' ; o.upto : figer la chambre telle qu'elle était à ce souvenir (rejouer) */
  constructor(o = {}) {
    this.time = o.time || 'night';
    const ids = o.upto ? GOM_ORDER.slice(0, GOM_ORDER.indexOf(o.upto) + 1) : [...new Set(SAVE.gom.map((g) => g.id))];
    this.ids = ids; this.h = new Set(ids); this.n = this.h.size; this.frozen = !!(o.upto || o.frozen);
    const now = roomKeys(ids); this.now = new Set(now);
    let seen = this.frozen ? null : SAVE.roomSeen; if (!Array.isArray(seen)) seen = now; // première visite : rien à révéler
    this.a = {}; for (const t of TR) this.a[t.key] = seen.includes(t.key) ? 1 : 0;
    // ce qui change depuis la dernière visite : d'abord ce qui s'en va (les cartons…), puis ce qui arrive, dans l'ordre des souvenirs
    const rank = (t) => (t.gom ? GOM_ORDER.indexOf(t.gom) : -1);
    const leaving = TR.filter((t) => this.a[t.key] === 1 && !this.now.has(t.key)), arriving = TR.filter((t) => this.a[t.key] === 0 && this.now.has(t.key)).sort((p, q) => rank(p) - rank(q) || p.z - q.z);
    this.todo = [...leaving.map((t) => ({ t, dir: -1 })), ...arriving.map((t) => ({ t, dir: 1 }))]; this.todoSet = new Set(this.todo.map((d) => d.t.key));
    const n0 = this.frozen || typeof SAVE.roomN !== 'number' ? this.n : Math.min(SAVE.roomN, this.n); this.lv = this.todo.length ? n0 : this.n; this.lv0 = this.lv;
    this.anim = {}; this.glints = []; this.revealing = false; this.done = !this.todo.length;
    // pendant la révélation, les traces concernées (et celles qu'elles recouvrent) sont peintes à la volée
    this.liveSet = TR.filter((t) => t.live || this.todoSet.has(t.key) || (this.todo.some((d) => d.t.z < t.z && overlap(d.t.box, t.box)) && this.a[t.key] === 1 && this.now.has(t.key)));
    this.cache = { sig: '', cv: [null, null, null], ok: [false, false, false], R: null }; this.off = {}; this.spr = {};
    this.stars = Array.from({ length: 46 }, (_, i) => ({ x: rand(172, 328), y: rand(238, 392), r: rand(0.4, 1.25), p: rand(TAU), k: i / 46 }));
    this.shoot = { t: -9, x: 0, y: 0 }; this.sheenT = rand(0, 10);
    if (this.done && !this.frozen) this.commit();
  }
  get L() { return clamp(this.lv / 16, 0, 1); }
  /** Les rideaux : tirés (une mince fente de jour froid) tant que le soleil n'est pas entré, ouverts ensuite. */
  get shut() { return !this.h.has('soleil'); }
  get curtK() { return this.shut ? CLOSED : 1; }
  /** Faire éclore, une à une, les traces nouvelles depuis la dernière visite (le joueur regarde). onEach(trace) : pour tourner la tête. */
  async reveal(onEach, o = {}) {
    if (this.revealing || this.done) return; this.revealing = true; const n = this.todo.length; const t0 = G.t; let i = 0; const gap = o.cam ? 1.55 : 1.35; let fx = null;
    for (const d of this.todo) {
      const at0 = t0 + (d.dir < 0 ? i * 0.7 : i * gap); await until(() => G.t >= at0);
      this.anim[d.t.key] = { t0: G.t, dur: d.dir < 0 ? 2.4 : 3.4, dir: d.dir }; onEach?.(d.t, d.dir);
      const [x0, y0, x1, y1] = d.t.box; const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      if (d.dir > 0) { this.glints.push({ x: cx, y: cy, t: G.t, h: GOM[d.t.gom]?.h ?? 40, w: Math.min(70, x1 - x0) }); if (o.cam && (!fx || Math.hypot(cx - fx[0], cy - fx[1]) > 50)) { fx = [cx, cy]; this.focus(cx, cy); }
        for (let k = 0; k < 3; k++) G.P.add(cx + rand(-(x1 - x0) / 2, (x1 - x0) / 2), cy + rand(-(y1 - y0) / 2, (y1 - y0) / 2), 0, rand(-6, -2), { h: 46, life: rand(1, 1.8), k: 4, s: rand(2.5, 4), drag: 1, grav: 0, tur: 1, a: 0.8 }); audio.note(audio.snap(9 + (i % 5) * 2), { kind: 'bell', vel: 0.1, pan: (cx - 200) / 260 }); for (let k = 0; k < 6; k++) G.P.add(cx + rand(-10, 10), cy + rand(-8, 8), rand(-6, 6), rand(-12, -3), { h: GOM[d.t.gom]?.h ?? 42, life: rand(1.6, 2.6), k: 3, s: rand(1, 1.8), drag: 0.8, grav: -2, tur: 4, a: 0.55 }); }
      else audio.hiss({ f: 900, q: 0.6, a: 0.025, atk: 0.4, dec: 1.2, type: 'lowpass' });
      i++;
    }
    await until(() => Object.values(this.anim).every((a) => G.t - a.t0 >= a.dur));
    if (o.cam && fx) { camTo(...ROOM.cam, 0.9); await sleep(1.1); }
    this.commit(); void n;
  }
  /** Un léger mouvement de caméra vers ce qui éclot (sans jamais sortir du cadre habituel de la chambre). */
  focus(x, y) {
    const [X, Y, Z] = ROOM.cam; const z = Z * 1.1; const k0 = G.scale * Z, k1 = G.scale * z; const mx = G.W / 2 / k0 - G.W / 2 / k1, my = G.H / 2 / k0 - G.H / 2 / k1;
    camTo(X + clamp((x - X) * 0.7, -mx, mx), Y + clamp((y - Y) * 0.7, -my, my), z, 0.8);
  }
  /** La chambre a été vue telle qu'elle est : on s'en souvient pour la prochaine visite. */
  commit() {
    for (const t of TR) this.a[t.key] = this.now.has(t.key) ? 1 : 0; this.anim = {}; this.todo = []; this.todoSet = new Set(); this.liveSet = TR.filter((t) => t.live); this.done = true; this.lv = this.n;
    if (this.frozen) return; SAVE.roomSeen = [...this.now]; SAVE.roomN = this.n; save();
  }
  update(dt) {
    for (const k in this.anim) { const an = this.anim[k]; const u = clamp((G.t - an.t0) / an.dur, 0, 1); this.a[k] = an.dir > 0 ? u : 1 - u; }
    if (!this.done && this.revealing) { const tot = Object.keys(this.anim).length; const u = this.todo.length ? Object.values(this.anim).reduce((s, an) => s + clamp((G.t - an.t0) / an.dur, 0, 1), 0) / this.todo.length : 1; this.lv = lerp(this.lv0, this.n, easeInOut(u)); void tot; }
    this.glints = this.glints.filter((g) => G.t - g.t < 3.5);
  }

  // ----- dessin -----
  /** Fond de la chambre : sol, mur, fenêtre (o.sky dessine le dehors), traces, plantes, rideaux. */
  drawBack(ctx, o = {}) {
    const L = this.L; this._curt = o.curtains ?? this.curtK; this.shell(ctx);
    const wp = smooth(6, 12, this.lv); if (wp > 0.01) { ctx.save(); ctx.globalAlpha = 0.08 * wp; ctx.strokeStyle = INK; ctx.lineWidth = 0.7; ctx.lineCap = 'round'; ctx.stroke(wallpaper()); ctx.restore(); }
    this.window(ctx, o.sky);
    this.drawStatic(ctx);
    // les traces peintes à la volée (éclosion, ou vivantes)
    for (const t of this.liveSet) { const a = this.a[t.key]; if (a <= 0.001) continue; if (this.anim[t.key] && a < 1) this.bloom(ctx, t, a); else t.draw(ctx, this); }
    this.plants(ctx);
    curtains(ctx, o.curtains ?? this.curtK, o.sway ?? (this.shut ? Math.sin(G.t * 0.37) * 0.3 : 0), { wash: 'peche', breeze: o.breeze ?? 0.5 });
  }
  /** Le mur et le parquet, peints à la gouache (une fois, en cache) : froids et sourds au début, plus chauds et plus clairs
   *  à mesure que la vie revient. Par-dessus, à chaque image, les lames du parquet et la plinthe, à la craie. */
  shell(ctx) {
    const Lq = Math.round(this.L * 30) / 30; const box = coverBox(...ROOM.cam, 60);
    (this.bd || (this.bd = new Backdrop(0.5))).draw(ctx, `${Lq}|${this.time}|${this.shut ? 1 : 0}`, box, (g) => this.paintShell(g, box, Lq));
    const X0 = box[0], X1 = box[2], Y1 = box[3]; const a = 0.9; const vx = 200, vy = F - 520; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineWidth = 0.9 / (ink.scale || 1);
    ctx.beginPath(); for (let i = -16; i <= 16; i++) { const bx = vx + i * 34; const k = (Y1 - vy) / (F - vy); ctx.moveTo(bx, F + 1); ctx.lineTo(vx + (bx - vx) * k, Y1); } ctx.globalAlpha = (0.07 + 0.04 * this.L) * a; ctx.stroke();
    // les abouts des lames (en quinconce), de plus en plus espacés vers nous
    ctx.beginPath(); for (let i = -16; i < 16; i++) { const j = ((i * 7) % 5 + 5) % 5; const yy = F + 14 + j * 9 + (((i * 13) % 3 + 3) % 3) * 46 + j * j * 3; if (yy > Y1) continue; const k = (yy - vy) / (F - vy); const xa = vx + (vx + i * 34 - vx) * k, xb = vx + (vx + (i + 1) * 34 - vx) * k; ctx.moveTo(xa, yy); ctx.lineTo(xb, yy); } ctx.globalAlpha = (0.06 + 0.03 * this.L) * a; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X0, F - 10); ctx.lineTo(X1, F - 10); ctx.globalAlpha = 0.26 * a; ctx.stroke(); ctx.globalAlpha = 1;
    stroke(ctx, `M${X0} ${F} L${X1} ${F}`, { w: 1.4, a, seed: 2 });
  }
  /** La lumière du dehors selon l'heure : [teinte, saturation, force]. */
  get day() { return { rain: [214, 30, 0.75], morning: [40, 70, 1.5], dusk: [22, 70, 1.15], night: [224, 46, 1] }[this.time] || [224, 46, 1]; }
  paintShell(g, [X0, Y0, X1, Y1], L) {
    const [wx0, wy0, wx1, wy1] = ROOM.win; const rgb = (c, a = 1) => `rgba(${c.map((v) => Math.round(v)).join(',')},${a})`; const mix = (p, q) => p.map((v, i) => lerp(v, q[i], L));
    const [dh, ds, dk] = this.day; const shut = this.shut ? 0.3 : 1;
    // le mur : un bleu d'ardoise au début (la pièce est froide), puis un violet prune, plus clair près de la fenêtre
    const wt = mix([15, 18, 52], [30, 24, 70]), wm = mix([25, 30, 74], [56, 42, 98]), wb = mix([19, 22, 60], [44, 32, 80]);
    let gr = g.createLinearGradient(0, 60, 0, F); gr.addColorStop(0, rgb(wt)); gr.addColorStop(0.58, rgb(wm)); gr.addColorStop(1, rgb(wb)); g.fillStyle = gr; g.fillRect(X0, Y0, X1 - X0, F - Y0);
    // le jour (ou la lune) qui déborde de la fenêtre sur le mur
    g.save(); g.translate((wx0 + wx1) / 2, (wy0 + wy1) / 2 + 10); g.scale(1, 1.15); gr = g.createRadialGradient(0, 0, 40, 0, 0, 250); gr.addColorStop(0, `hsla(${dh},${ds}%,74%,${0.15 * dk * shut})`); gr.addColorStop(0.5, `hsla(${dh},${ds}%,66%,${0.05 * dk * shut})`); gr.addColorStop(1, `hsla(${dh},${ds}%,60%,0)`); g.fillStyle = gr; g.fillRect(-300, -300, 600, 600); g.restore();
    gouache(g, X0, Y0, X1, F, { light: 0.5 + 0.3 * L, dark: 0.62, sc: 1.7 });
    // l'ombre du plafond et des angles : la lumière reste au milieu de la pièce
    gr = g.createLinearGradient(0, Y0, 0, 250); gr.addColorStop(0, 'rgba(5,6,24,0.7)'); gr.addColorStop(1, 'rgba(5,6,24,0)'); g.fillStyle = gr; g.fillRect(X0, Y0, X1 - X0, 250 - Y0);
    for (const [xa, xb] of [[-40, 90], [440, 320]]) { gr = g.createLinearGradient(xa, 0, xb, 0); gr.addColorStop(0, `rgba(5,6,24,${0.5 - 0.2 * L})`); gr.addColorStop(1, 'rgba(5,6,24,0)'); g.fillStyle = gr; g.fillRect(Math.min(xa, xb) - (xa < xb ? 600 : 0), Y0, Math.abs(xb - xa) + 600, F - Y0); }
    // la plinthe : une bande un peu plus claire que le mur, avec son ombre dessous
    g.fillStyle = rgb(mix([30, 35, 82], [66, 50, 108]), 0.85); g.fillRect(X0, F - 10, X1 - X0, 10);
    // le parquet : plus sombre et plus chaud que le mur ; il s'éclaire près du mur et se perd dans l'ombre vers nous
    const f0 = mix([24, 26, 66], [60, 42, 86]), f1 = mix([17, 18, 50], [42, 30, 70]), f2 = mix([9, 10, 32], [20, 16, 46]);
    gr = g.createLinearGradient(0, F, 0, Math.max(F + 320, Y1)); gr.addColorStop(0, rgb(f0)); gr.addColorStop(0.3, rgb(f1)); gr.addColorStop(1, rgb(f2)); g.fillStyle = gr; g.fillRect(X0, F, X1 - X0, Y1 - F);
    // des lames de teintes légèrement différentes (une sur deux, et quelques-unes plus claires)
    const vx = 200, vy = F - 520; const kk = (Y1 - vy) / (F - vy); for (let i = -16; i < 16; i++) { const tn = ((i * 7) % 5 + 5) % 5; const al = [0.05, 0, 0.09, 0.02, 0.06][tn]; if (!al) continue; const xa = vx + i * 34, xb = xa + 34; g.fillStyle = tn === 2 ? `rgba(255,226,200,${al * (0.5 + 0.5 * L)})` : `rgba(5,5,24,${al * 2.2})`; g.beginPath(); g.moveTo(xa, F); g.lineTo(xb, F); g.lineTo(vx + (xb - vx) * kk, Y1); g.lineTo(vx + (xa - vx) * kk, Y1); g.closePath(); g.fill(); }
    gouache(g, X0, F, X1, Y1, { light: 0.45 + 0.2 * L, dark: 0.7, sc: 2.4, oy: 40 });
    gr = g.createLinearGradient(0, F, 0, F + 30); gr.addColorStop(0, 'rgba(4,4,20,0.5)'); gr.addColorStop(1, 'rgba(4,4,20,0)'); g.fillStyle = gr; g.fillRect(X0, F, X1 - X0, 30);
    // les ombres de contact des meubles qui ne bougent jamais : le lit, la table de nuit
    shadow(g, 188, F + 5, 196, 15, 0.75); shadow(g, 370, F + 4, 42, 9, 0.6);
  }
  drawStatic(ctx) {
    const cz = ROOM.cam[2]; const sig = TR.filter((t) => !t.live && !this.liveSet.includes(t) && this.a[t.key] >= 1).map((t) => t.key).join(',') + `|${this.n}|${['or', 'peche', 'ciel', 'sauge', 'rose'].map((k) => Math.round((G.color[k] || 0) * 8)).join('')}|${G.W}x${G.H}+${G.HX || 0}@${G.dpr}`;
    const C = this.cache; if (sig !== C.sig) { C.sig = sig; C.ok = [false, false, false]; const hw = G.W / 2 / (G.scale * cz), hh = G.H / 2 / (G.scale * cz); C.R = [Math.floor(ROOM.cam[0] - hw - 30), Math.floor(Math.max(60, ROOM.cam[1] - hh - 30)), Math.ceil(ROOM.cam[0] + hw + 30), Math.ceil(ROOM.cam[1] + hh + 30 + (G.HX || 0) / (G.scale * cz))]; C.keys = sig.split('|')[0].split(','); }
    const j = ink.frame % 3; if (!C.ok[j]) this.renderCache(j);
    const R = C.R; ctx.globalAlpha = 1; ctx.drawImage(C.cv[j], R[0], R[1], R[2] - R[0], R[3] - R[1]);
  }
  renderCache(j) {
    const C = this.cache; const R = C.R; const k = Math.min(2.6, G.dpr * G.scale * ROOM.cam[2]); const c = C.cv[j] || (C.cv[j] = document.createElement('canvas'));
    const w = Math.ceil((R[2] - R[0]) * k), h = Math.ceil((R[3] - R[1]) * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(k, 0, 0, k, -R[0] * k, -R[1] * k);
    const f = ink.frame, sc = ink.scale; ink.frame = 977 + j * 13; ink.scale = G.scale * ROOM.cam[2];
    for (const key of C.keys) TRK[key]?.draw(g, this);
    ink.frame = f; ink.scale = sc; C.ok[j] = true;
  }
  /** Petite toile en cache (3 variantes d'encre qui « bouillent »), repeinte seulement quand sa signature change.
   *  Elle est posée avec une légère rotation autour de piv (le balancement), et une opacité a. */
  sprite(ctx, key, box, sig, fn, piv, rot = 0, a = 1) {
    const S = this.spr[key] || (this.spr[key] = { sig: '', cv: [], ok: [] }); sig += `|${['or', 'peche', 'ciel', 'sauge', 'rose'].map((c) => Math.round((G.color[c] || 0) * 8)).join('')}|${G.W}x${G.H}+${G.HX || 0}@${G.dpr}`;
    if (S.sig !== sig) { S.sig = sig; S.ok = []; }
    const [x0, y0, x1, y1] = box; const j = ink.frame % 3;
    if (!S.ok[j]) { const k = Math.min(2.6, G.dpr * G.scale * ROOM.cam[2]); const c = S.cv[j] || (S.cv[j] = document.createElement('canvas')); const w = Math.ceil((x1 - x0) * k), h = Math.ceil((y1 - y0) * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
      const f = ink.frame, sc = ink.scale; ink.frame = 977 + j * 13; ink.scale = G.scale * ROOM.cam[2]; fn(g); ink.frame = f; ink.scale = sc; S.ok[j] = true; }
    ctx.save(); if (rot) { ctx.translate(piv[0], piv[1]); ctx.rotate(rot); ctx.translate(-piv[0], -piv[1]); } ctx.globalAlpha = a; ctx.drawImage(S.cv[j], x0, y0, x1 - x0, y1 - y0); ctx.restore(); ctx.globalAlpha = 1;
  }
  /** Éclosion d'une trace : peinte dans une petite toile, puis révélée par une tache qui s'étale depuis son centre. */
  bloom(ctx, t, a) {
    const [x0, y0, x1, y1] = t.box; const p = 8; const k = Math.min(2.6, G.dpr * G.scale * G.cam.z); const w = Math.ceil((x1 - x0 + p * 2) * k), h = Math.ceil((y1 - y0 + p * 2) * k);
    const c = this.off[t.key] || (this.off[t.key] = document.createElement('canvas')); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.setTransform(k, 0, 0, k, -(x0 - p) * k, -(y0 - p) * k);
    const sc = ink.scale; ink.scale = k / G.dpr; t.draw(g, this); ink.scale = sc;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; const Rm = Math.hypot(x1 - x0, y1 - y0) * 0.6 + 10; const u = easeOut(a); const r = Rm * (0.15 + 0.85 * u);
    g.globalCompositeOperation = 'destination-in'; const gr = g.createRadialGradient(cx, cy, r * 0.45, cx, cy, r); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr;
    const sh = new Path2D(); const bl = blob(cx, cy, r * 1.05, r * 1.05, (t.z * 7) % 5 + G.t * 0.02, 0.16, 26, 0); sh.moveTo(bl[0], bl[1]); for (let i = 2; i < bl.length; i += 2) sh.lineTo(bl[i], bl[i + 1]); sh.closePath(); g.fill(sh);
    g.globalCompositeOperation = 'source-over'; const sw = this.anim[t.key]?.dir > 0 ? 1 + 0.06 * Math.sin(clamp(a * 1.25, 0, 1) * Math.PI) : 1; ctx.save(); ctx.globalAlpha = smooth(0, 0.6, a); ctx.translate(cx, cy); ctx.scale(sw, sw); ctx.translate(-cx, -cy); ctx.drawImage(c, x0 - p, y0 - p, w / k, h / k); ctx.restore();
  }
  /** Le dehors : le ciel du moment, la ville d'en face, une branche qui reverdit, des reflets sur les carreaux. */
  window(ctx, sky) {
    const [x0, y0, x1, y1] = ROOM.win; const L = this.L, lv = this.lv; ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
    ctx.globalAlpha = 1; ctx.fillStyle = '#081028'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    if (sky) sky(ctx); else this.sky(ctx);
    cityBand(ctx);
    // sur les toits d'en face : des balconnières fleuries, puis une guirlande sur une terrasse
    if (lv > 9) { const k = smooth(9, 12, lv); for (const [x, y, hh] of [[204, 403, 346], [212, 403, 30], [287, 390, 44], [293, 390, 346], [255, 398, 120]]) { ctx.globalAlpha = 0.55 * k; ctx.fillStyle = `hsl(${hh},70%,72%)`; ctx.beginPath(); ctx.arc(x, y, 1.3, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
    if (lv > 13) { const k = smooth(13, 16, lv); ctx.strokeStyle = INK; ctx.globalAlpha = 0.35 * k; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(232, 392); ctx.quadraticCurveTo(250, 398, 270, 390); ctx.stroke(); for (let i = 0; i < 6; i++) { const u = (i + 0.5) / 6; const p = qpt([232, 392], [250, 398], [270, 390], u); ctx.globalAlpha = k * (0.6 + 0.4 * Math.sin(G.t * 2 + i)); ctx.fillStyle = `hsl(${[44, 20, 346, 200][i % 4]},90%,78%)`; ctx.beginPath(); ctx.arc(p[0], p[1] + 1.5, 0.9, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
    this.branch(ctx);
    glassSheen(ctx, x0, y0, x1, y1);
    // un reflet qui glisse lentement sur la vitre
    const s = ((G.t + this.sheenT) % 14) / 14; if (s < 0.5) { const u = s / 0.5; const xx = lerp(x0 - 60, x1 + 40, u); ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.05 * Math.sin(u * Math.PI); ctx.fillStyle = '#e8e4ff'; ctx.beginPath(); ctx.moveTo(xx, y0); ctx.lineTo(xx + 18, y0); ctx.lineTo(xx - 40, y1); ctx.lineTo(xx - 58, y1); ctx.closePath(); ctx.fill(); ctx.restore(); }
    ctx.restore(); void L;
  }
  /** Les ciels de la chambre (le matin et la pluie sont fournis par les scènes). */
  sky(ctx) {
    const [x0, y0, x1, y1] = ROOM.win; const lv = this.lv; const T = this.time;
    if (T === 'dusk') { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#0d1642'); g.addColorStop(0.55, '#2c2a62'); g.addColorStop(0.85, `hsl(${lerp(250, 340, G.color.rose || 0)},45%,${N(40 + 12 * (G.color.rose || 0))}%)`); g.addColorStop(1, `hsl(22,${N(40 + 30 * (G.color.peche || 0))}%,62%)`); ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); }
    else { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#060c26'); g.addColorStop(1, `rgb(${N(14 + 10 * this.L)},${N(20 + 8 * this.L)},${N(54 + 6 * this.L)})`); ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); wash(ctx, `M${x0} ${y0} L${x1} ${y0} L${x1} ${y1} L${x0} ${y1} Z`, 'ciel', 0.08); }
    // étoiles : de plus en plus nombreuses à mesure que la vie revient ; elles scintillent
    const nst = Math.round(lerp(10, 46, smooth(0, 14, lv)) * (T === 'dusk' ? 0.4 : 1)); ctx.fillStyle = INK;
    for (let i = 0; i < nst; i++) { const s = this.stars[i]; if (T === 'dusk' && s.y > 330) continue; ctx.globalAlpha = (0.3 + 0.4 * (0.5 + 0.5 * Math.sin(G.t * (1.1 + s.k) + s.p))) * (s.k < 0.25 ? 1 : 0.8); ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
    if (lv >= 3 || T === 'dusk') stroke(ctx, 'M302 252 Q326 270 302 288 Q314 270 302 252 Z', { w: 1.2, a: 0.85 }); // la lune
    // une étoile filante, de temps en temps, quand il est heureux
    if (lv >= 11 && T !== 'dusk') { const sh = this.shoot; if (G.t - sh.t > 9 + (sh.x % 5)) { sh.t = G.t; sh.x = rand(200, 320); sh.y = rand(246, 300); } const u = (G.t - sh.t) / 0.9; if (u < 1) { ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineWidth = 1; ctx.globalAlpha = Math.sin(u * Math.PI) * 0.8; ctx.beginPath(); ctx.moveTo(sh.x - u * 40, sh.y + u * 16); ctx.lineTo(sh.x - u * 40 + 14, sh.y + u * 16 - 6); ctx.stroke(); ctx.globalAlpha = 1; } }
  }
  /** Une branche d'arbre entre dans le cadre : nue, puis des feuilles, puis des fleurs. Elle bouge un peu. */
  branch(ctx) {
    const lv = this.lv; const k = smooth(2.5, 4, lv); if (k < 0.01) return; const q = (v) => Math.round(v * 20) / 20;
    const leaves = q(smooth(5, 9, lv)), flowers = q(smooth(11, 14, lv)); const sw = Math.sin(G.t * 0.7) * 0.022 + Math.sin(G.t * 1.9) * 0.006;
    this.sprite(ctx, 'branch', [248, 264, 348, 340], `${leaves},${flowers}`, (g) => this.branchInk(g, leaves, flowers), [336, 330], -sw, k);
  }
  branchInk(ctx, leaves, flowers) {
    const k = 1, sw = 0;
    const P = (u) => [lerp(336, 268, u) + 0, lerp(322, 300, u) - Math.sin(u * Math.PI) * 10 + sw * u * u];
    ctx.save(); ctx.globalAlpha = k; let d = 'M336 330 '; for (let i = 1; i <= 8; i++) { const [x, y] = P(i / 8); d += `L${N(x)} ${N(y)} `; } d += 'M300 304 L296 292 M286 304 L280 314 M316 312 L310 300';
    stroke(ctx, d, { w: 1.6, a: 0.7 * k, double: false, halo: 0.5, seed: 540 });
    const spots = [[0.15, -1], [0.3, 1], [0.42, -1], [0.55, 1], [0.66, -1], [0.78, 1], [0.9, -1], [0.97, 1], [0.48, -1.3], [0.72, 1.4]];
    spots.forEach(([u, sd], i) => { const [x, y] = P(u); const a = sd * (0.9 + 0.3 * Math.sin(i)); const L2 = (6 + (i % 3) * 2) * leaves; if (L2 > 0.5) { const tx = x + Math.cos(-Math.PI / 2 + a) * L2, ty = y + Math.sin(-Math.PI / 2 + a) * L2 * 0.8;
      obj(ctx, `M${N(x)} ${N(y)} Q${N((x + tx) / 2 - 3)} ${N((y + ty) / 2)} ${N(tx)} ${N(ty)} Q${N((x + tx) / 2 + 3)} ${N((y + ty) / 2 + 1)} ${N(x)} ${N(y)} Z`, { w: 0.8, seed: 541 + i, fill: '#0c1534', wash: 'sauge', wa: 0.5 }); }
      if (flowers > 0.05 && i % 3 === 0) { ctx.globalAlpha = flowers * 0.9 * k; ctx.fillStyle = `hsl(${340 + i * 3},70%,82%)`; for (let q = 0; q < 5; q++) { const an = (q / 5) * TAU; ctx.beginPath(); ctx.arc(x + Math.cos(an) * 1.9, y - 3 + Math.sin(an) * 1.9, 1.4, 0, TAU); ctx.fill(); } ctx.fillStyle = '#ffe3a0'; ctx.beginPath(); ctx.arc(x, y - 3, 0.9, 0, TAU); ctx.fill(); ctx.globalAlpha = k; } });
    ctx.restore(); ctx.globalAlpha = 1;
  }
  /** Les plantes : fanées au début ; elles reprennent avec la pluie, poussent, fleurissent. */
  plants(ctx) {
    const lv = Math.round(this.lv * 5) / 5; const t = G.t; // le niveau est arrondi : la plante n'est repeinte qu'en grandissant
    this.sprite(ctx, 'sill', [256, 360, 352, 448], `${lv}`, (g) => plant(g, 304, 422, 0.66 + 0.16 * smooth(2, 12, lv), 0, { wilt: 1 - smooth(1.5, 5, lv), lush: smooth(7, 13, lv), flower: smooth(12, 15, lv) }), [304, 436], Math.sin(t * 0.7) * 0.03 + Math.sin(t * 1.7) * 0.008);
    this.sprite(ctx, 'floor', [-84, 588, 148, 778], `${lv}`, (g) => floorPlant(g, 30, 760, lv), [30, 760], (Math.sin(t * 0.6) * 0.018 + Math.sin(t * 1.5 + 1) * 0.006) * (0.4 + smooth(2, 9, lv)));
  }
  /** Lumières propres à la chambre (passe additive) : chaleur d'ambiance, guirlande, carte du ciel, lampe, éclosions. o.lamp : 0..1 */
  light(ctx, o = {}) {
    const L = this.L; const lamp = o.lamp ?? 0;
    // les grandes lueurs d'ambiance, immobiles : réunies dans une seule petite toile (elles sont floues, une basse définition suffit)
    const A = this.amb || (this.amb = { L: -1, cv: document.createElement('canvas') }); const Lq = Math.round(L * 50) / 50; const B = [-140, 80, 540, 800], ks = 0.5;
    if (A.L !== Lq) { A.L = Lq; const c = A.cv; c.width = (B[2] - B[0]) * ks; c.height = (B[3] - B[1]) * ks; const g = c.getContext('2d'); g.setTransform(ks, 0, 0, ks, -B[0] * ks, -B[1] * ks); g.globalCompositeOperation = 'lighter';
      glow(g, 200, 420, 330, lerp(218, 36, Lq), 0.035 + 0.06 * Lq); // l'air de la pièce : bleu froid, puis ambre
      if (Lq < 0.5) glow(g, 250, 330, this.shut ? 110 : 200, 215, 0.05 * (1 - Lq * 2) * (this.shut ? 0.5 : 1)); // au début, la lumière bleue et lourde de la fenêtre
      if (Lq > 0.2) { const w = smooth(0.2, 1, Lq); glow(g, 150, 560, 230, 30, 0.075 * w); glow(g, 60, 470, 120, 340, 0.045 * w); glow(g, 340, 560, 180, 36, 0.05 * w); }
      if (Lq > 0.45) { const w = smooth(0.45, 1, Lq); g.save(); g.translate(214, 750); g.scale(1, 0.22); glow(g, 0, 0, 210, 32, 0.07 * w); g.restore(); glow(g, 104, 300, 140, 300, 0.03 * w); } } // la chaleur s'installe : autour du lit, sur les souvenirs
    ctx.globalAlpha = 1; ctx.drawImage(A.cv, B[0], B[1], B[2] - B[0], B[3] - B[1]);
    // le jour de la fenêtre posé sur le parquet (une simple fente tant que les rideaux sont tirés)
    { const [wx0, , wx1] = ROOM.win; const [dh, ds, dk] = this.day; const op = o.curtains ?? this._curt ?? this.curtK; const k = (o.day ?? 1) * dk * (op < 0.2 ? 1.5 : 1);
      windowLight(ctx, [wx0 - 112, wx1 - 76, F + 3], [wx0 - 214, wx1 - 138, F + 178], dh, 0.085 * k, { open: Math.max(op, 0.05), sat: ds + 10, fall: 0.22 }); }
    const la = this.a.lights || 0; if (la > 0.01) { const lit = Math.round(lerp(4, BULBS.length, smooth(5, 15, this.lv))); BULBS.forEach(([x, y, hh], i) => { if ((i * 5) % BULBS.length >= lit) return; const tw = 0.7 + 0.3 * Math.sin(G.t * (0.9 + (i % 3) * 0.3) + i * 1.7); glow(ctx, x, y + 4, 26, hh, (0.12 + 0.08 * L) * tw * la); glow(ctx, x, y + 4, 6, hh, 0.6 * tw * la); }); }
    const l2 = this.a.lights2 || 0; if (l2 > 0.01) BULBS2.forEach(([x, y, hh], i) => { const tw = 0.7 + 0.3 * Math.sin(G.t * (0.8 + (i % 3) * 0.35) + i * 2.3); glow(ctx, x, y + 3, 24, hh, 0.17 * tw * l2); glow(ctx, x, y + 3, 5, hh, 0.65 * tw * l2); });
    const sa = this.a['g:ciel'] || 0; if (sa > 0.01) STARMAP.forEach(([x, y], i) => glow(ctx, x, y, 5, 220, sa * 0.4 * Math.max(0, Math.sin(G.t * 1.3 + i * 2.1))));
    const ja = this.a['g:pluie'] || 0; if (ja > 0.01) glow(ctx, 189, 424, 16, 200, 0.12 * ja);
    const pa = this.a['g:couchant'] || 0; if (pa > 0.01) glow(ctx, 376, 496, 26, 20, 0.08 * pa);
    if (lamp > 0.01 && this.now.has('lamp')) { const [lx, ly] = ROOM.lamp; glow(ctx, lx, ly + 4, (150 + 60 * L) * lamp, 38, (0.16 + 0.1 * L) * lamp); glow(ctx, lx, ly, 24, 44, 0.5 * lamp); ctx.save(); ctx.translate(lx, ROOM.floor); ctx.scale(0.5, 1); glow(ctx, 0, 26, 50, 40, 0.12 * lamp); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.rect(ROOM.win[0], ROOM.win[1], ROOM.win[2] - ROOM.win[0], ROOM.win[3] - ROOM.win[1]); ctx.clip(); glow(ctx, 318, 404, 12, 40, 0.18 * lamp); ctx.restore(); } // la lampe se reflète dans la vitre
    for (const g of this.glints) { const u = (G.t - g.t) / 3.5; const e = Math.sin(u * Math.PI); glow(ctx, g.x, g.y, 30 + u * 30, g.h, 0.3 * e);
      // un rayon de lumière doux tombe sur ce qui éclot (comme un projecteur de théâtre, très pâle)
      const top = Math.max(70, g.y - 300), w = (g.w || 40) * 0.6 + 6; const gr = ctx.createLinearGradient(0, top, 0, g.y + 16); gr.addColorStop(0, `hsla(${g.h},60%,82%,0)`); gr.addColorStop(0.75, `hsla(${g.h},60%,82%,${N(0.07 * e)})`); gr.addColorStop(1, `hsla(${g.h},60%,82%,0)`);
      ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(g.x - 30 - 5, top); ctx.lineTo(g.x - 30 + 5, top); ctx.lineTo(g.x + w, g.y + 16); ctx.lineTo(g.x - w, g.y + 16); ctx.closePath(); ctx.fill(); }
  }
  /** Style de la couverture et de l'oreiller : couleur de fond, pièces de patchwork (une par souvenir). */
  quilt() { const L = this.L; return { fill: `rgb(${N(lerp(30, 44, L))},${N(lerp(28, 32, L))},${N(lerp(69, 82, L))})`, wa: lerp(0.14, 0.2, L), wash: L > 0.3 ? 'rose' : 'ciel' }; }
}

// papier peint : de minuscules brins dorés, en quinconce (un seul chemin, construit une fois)
let WP = null;
function wallpaper() { if (WP) return WP; WP = new Path2D(); for (let y = 120; y < 640; y += 34) for (let x = -120; x < 540; x += 30) { const ox = x + ((y / 34) % 2) * 15 + noise2(x, y) * 4; WP.moveTo(ox, y + 4); WP.quadraticCurveTo(ox + 1, y, ox, y - 4); WP.moveTo(ox, y); WP.quadraticCurveTo(ox + 3, y - 3, ox + 4, y - 2); WP.moveTo(ox, y + 1); WP.quadraticCurveTo(ox - 3, y - 2, ox - 4, y - 1); } return WP; }

/** Grande plante au sol (coin gauche) : fanée, penchée ; puis droite et fournie. */
function floorPlant(ctx, x, y, lv) {
  const life = smooth(2, 9, lv), lush = smooth(9, 15, lv); const wilt = 1 - life;
  ctx.save(); ctx.translate(x, y);
  const stems = [[-0.25, 74], [0.05, 92], [0.32, 70], [-0.5, 56], [0.55, 52], [-0.05, 104 * lush], [0.2, 84 * lush]];
  stems.forEach(([a0, len], i) => { if (len < 4) return; const sw = (i % 3 - 1) * 0.02; const a = -Math.PI / 2 + a0 * (1 + wilt * 0.6) + sw + wilt * Math.sign(a0 || 0.1) * 0.5; const l = len * (0.62 + 0.38 * life);
    const bend = wilt * 0.9 * Math.sign(a0 || 0.1); const mx = Math.cos(a) * l * 0.55, my = Math.sin(a) * l * 0.55; const tx = Math.cos(a + bend * 0.8) * l, ty = Math.sin(a + bend * 0.8) * l + wilt * l * 0.35;
    line(ctx, `M0 -14 Q${N(mx)} ${N(my - 14)} ${N(tx)} ${N(ty - 14)}`, 0.55, 1, 560 + i);
    const la = a + bend * 0.9 + (i % 2 ? 0.5 : -0.5) * (1 - wilt * 0.6); const lw = (9 + life * 5) * (1 - wilt * 0.35), ll = (20 + life * 10) * (1 - wilt * 0.3);
    const ex = tx + Math.cos(la) * ll, ey = ty - 14 + Math.sin(la) * ll; const nx = -Math.sin(la), ny = Math.cos(la); const cx = (tx + ex) / 2, cy = (ty - 14 + ey) / 2;
    obj(ctx, `M${N(tx)} ${N(ty - 14)} Q${N(cx + nx * lw)} ${N(cy + ny * lw)} ${N(ex)} ${N(ey)} Q${N(cx - nx * lw * 0.8)} ${N(cy - ny * lw * 0.8)} ${N(tx)} ${N(ty - 14)} Z`, { w: 1, seed: 570 + i, wash: 'sauge', wa: 0.08 + 0.42 * life });
    line(ctx, `M${N(tx)} ${N(ty - 14)} L${N(lerp(tx, ex, 0.8))} ${N(lerp(ty - 14, ey, 0.8))}`, 0.35, 0.6, 580 + i);
    if (wilt > 0.4 && i < 3) line(ctx, `M${N(ex)} ${N(ey)} l1 2`, 0.4 * wilt, 0.8, 590 + i); });
  obj(ctx, 'M-17 -16 L17 -16 L13 8 L-13 8 Z', { w: 1.3, seed: 595, fill: '#24204a', wash: 'peche', wa: 0.25 }); line(ctx, 'M-18 -16 L18 -16 L18 -11 L-18 -11', 0.7, 1, 596);
  if (wilt > 0.5) line(ctx, 'M10 10 Q14 12 18 11 M-8 10 l-4 1', 0.4 * wilt, 0.8, 597); // des feuilles tombées
  ctx.restore();
}

// ---------- Le lit : dormir (le corps tout entier sous la couverture, la tête sur l'oreiller), et le chat sur lui ----------
/** Courbe lisse (Catmull-Rom) passant par des points [x, y] rangés par x. */
function cr(P, x) {
  if (x <= P[0][0]) return P[0][1]; const n = P.length; if (x >= P[n - 1][0]) return P[n - 1][1];
  let i = 0; while (x > P[i + 1][0]) i++; const t = (x - P[i][0]) / (P[i + 1][0] - P[i][0]); const p0 = P[Math.max(0, i - 1)][1], p1 = P[i][1], p2 = P[i + 1][1], p3 = P[Math.min(n - 1, i + 2)][1];
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
}
// le patchwork : où se pose la pièce de chaque souvenir (u le long de la couverture, profondeur sous le dessus, taille, angle)
const PATCH = [[0.42, 14, 20, 15, 0.05], [0.72, 30, 18, 14, -0.06], [0.2, 34, 19, 15, 0.04], [0.58, 46, 22, 14, 0.03], [0.86, 14, 16, 13, -0.08], [0.1, 14, 17, 14, -0.05], [0.33, 54, 20, 13, 0.06], [0.68, 10, 18, 14, 0.07],
  [0.5, 30, 17, 15, -0.04], [0.92, 40, 15, 14, 0.05], [0.26, 16, 15, 13, 0.1], [0.8, 54, 20, 12, -0.03], [0.05, 44, 15, 15, 0.02], [0.6, 18, 15, 12, -0.1], [0.38, 34, 15, 14, 0.04], [0.74, 46, 15, 13, 0.08]];
/** Rideaux tirés : la même position que celle d'où partent les rideaux de la scène « Rideaux ». */
export const CLOSED = 0.03;
export const BED = { lie: [184, 597], sit: [214, 604], edge: [300, 606] };
const KEYS3 = [['lieSide', 'prop', 0, 0.38], ['prop', 'lean', 0.38, 0.72], ['lean', 'sitBed', 0.72, 1]];
/**
 * Le dormeur : assis dans son lit (lie = 0), couché sur le côté (lie = 1), la couverture sur les hanches (cover = 0) ou
 * remontée jusqu'au menton (cover = 1), assis au bord du lit (edge = 1). Même posture, même couverture qu'au réveil :
 * la couverture épouse le corps (épaule, taille, hanche, genoux repliés) et se soulève à chaque respiration ; le bras
 * du dessus passe dessous dès que le bord le recouvre (seule la main dépasse, près du menton). Le chat (facultatif) se
 * couche en rond sur ses jambes et monte et descend avec son souffle, en respirant à son propre rythme.
 */
export class Sleeper {
  constructor(room, o = {}) {
    this.room = room; const p = o.edge ? BED.edge : BED.sit; this.hero = new Hero({ x: p[0], y: p[1], s: 1.2, pose: o.edge ? 'sitEdge' : 'sitBed' }); this.hero.hunchK = o.hunch ?? 0.3;
    this.lie = 0; this.cover = 0; this.edge = o.edge ? 1 : 0; this.pull = !!o.pull; this.H = (x) => 0;
    // le chat (facultatif) : caché tant qu'on ne l'a pas posé (catPlace) ou fait entrer (catJourney). cx, cy : le sol sous son ventre ;
    // cBed : 1 = il marche sur la couverture (il suit son profil), cLift : hauteur du saut, cDir : −1 regarde à gauche, +1 à droite (fractionnaire pendant un demi-tour)
    this.cat = o.cat ? new Cat('sleep', { dir: -1, eyes: 0, happy: 1, purr: 0.25 }) : null; this.catAt = o.catAt || 'foot';
    Object.assign(this, { catShow: false, cx: 262, cy: 704, cLift: 0, cTilt: 0, cDir: -1, cBed: 0, cS: 0.34, cWig: 0, catW: 0, dent: 0, dentV: 0, watch: false }); smoothFacing(this, 'cDir');
  }
  update(dt) {
    const h = this.hero; const E = easeInOut;
    if (this.edge > 0) { h.blend('sitBed', 'sitEdge', E(this.edge)); [h.x, h.y] = [lerp(BED.sit[0], BED.edge[0], E(this.edge)), lerp(BED.sit[1], BED.edge[1], E(this.edge))]; h.grab('b', null); }
    else {
      const m = 1 - this.lie; const [a, b, m0, m1] = KEYS3.find((q) => m <= q[3]) || KEYS3[2]; h.blend(a, b, E(clamp((m - m0) / (m1 - m0), 0, 1)));
      // se coucher : la main du dessus se pose à plat sur le matelas et retient le buste, puis remonte vers le visage
      const plant = clamp((m - 0.03) / 0.13, 0, 1) * clamp((0.95 - m) / 0.17, 0, 1);
      const em = E(m); [h.x, h.y] = [lerp(BED.lie[0], BED.sit[0], em), lerp(BED.lie[1], BED.sit[1], em) - Math.sin(m * Math.PI) * 4];
      if (plant > 0.01) { h.grab('b', lerp(156, 188, clamp((m - 0.1) / 0.66, 0, 1)), M - 6, E(plant)); h.setHand('b', plant > 0.4 ? 'flat' : 'relax'); }
      else if (this.pull && this.lie >= 1 && this.cover > 0 && this.cover < 1) { const x0 = this.x0(); const w = clamp(this.cover / 0.12, 0, 1) * (1 - smooth(0.82, 1, this.cover)); h.grab('b', x0 + 3, M - this.H(x0 + 6) + 3, w); h.setHand('b', w > 0.3 ? 'grip' : 'relax'); }
      else { h.grab('b', null); h.setHand('b', 'relax'); }
      const sleepy = this.lie * this.cover; h.rate = lerp(1, 0.7, sleepy); h.amp = lerp(1, 1.4, sleepy); h.leafBreath = lerp(0.3, 1, sleepy);
    }
    h.cur.legs = this.edge > 0 ? 1 : 0;
    const sk = h.close * this.lie; h.worryX = -0.75 * sk; h.smileX = Math.max(h.smileX * (1 - sk), 0.28 * sk); h.blushX = Math.max(h.blushX * (1 - sk), 0.4 * sk);
    h.update(dt);
    this.profile();
    // le bras du dessus passe sous la couverture dès que le bord de celle-ci l'atteint (avant, il est entièrement dehors : aucun saut)
    const J = h.J; const armX = Math.max(...[J.shB, J.eB, J.hB].map((q) => h.toWorld(q).x)); h.armBUnder = this.edge <= 0 && this.lie > 0.4 && this.x0() < armX + 16;
    if (this.watch) h.lookX = lerp(h.lookX, 0.9, 1 - Math.exp(-dt * 3)); // il suit le chat des yeux
    if (this.cat) { const c = this.cat; c.update(dt); c.breath = Math.sin(G.t * 1.85 + 1.3) * 3.2; // le chat respire plus vite que lui (et plus visiblement)
      this.dentV += (-this.dent * 90 - this.dentV * 7) * dt; this.dent += this.dentV * dt; this.catW = lerp(this.catW, this.cBed > 0.5 ? 1 : 0, 1 - Math.exp(-dt * 4)); }
  }
  /** Bord de la couverture (côté tête). */
  x0() { const k = easeInOut(1 - this.lie), off = 1 - easeInOut(this.cover), e = easeInOut(this.edge); return lerp(lerp(130, 176, k), lerp(206, 216, k), off) + e * 64; }
  /** Profil du dessus de la couverture (hauteur au-dessus du matelas, en x). Identique au réveil, plus un souffle à la hanche (le chat y est couché). */
  profile() {
    const k = easeInOut(1 - this.lie), off = 1 - easeInOut(this.cover), e = easeInOut(this.edge); const br = Math.sin(this.hero.ph) * this.hero.amp * (1 - k) * (1 - off * 0.5);
    const g = (x, c, w, hh) => hh * Math.exp(-((x - c) * (x - c)) / (2 * w * w)); const sm = (...v) => Math.pow(v.reduce((s, q) => s + Math.pow(Math.max(0, q), 4), 0), 0.25);
    const LIE = [[112, 30], [128, 48], [142, 58 + br * 2.2], [158, 53 + br * 1.8], [176, 46 + br * 1.3], [202, 53 + br * 0.8], [228, 46 + br * 0.55], [250, 40 + br * 0.4], [266, 41 + br * 0.2], [286, 31], [306, 24], [320, 15], [336, 12], [350, 12]];
    const hSit = (x) => sm(g(x, 238, 30, 30), g(x, 284, 28, 22), g(x, 322, 10, 20), 11);
    const base = (x) => lerp(cr(LIE, x), hSit(x), k) * (1 - e * 0.55) + (e > 0 ? Math.sin(x * 0.21) * 3 * e : 0);
    // la couverture s'enfonce sous le chat (son poids, plus une ondulation amortie à l'atterrissage)
    const sink = this.cat && this.catShow && this.cBed > 0 ? this.dent + 2.6 * this.catW : 0; const cx = this.cx;
    this.H = sink ? (x) => base(x) - sink * Math.exp(-((x - cx) * (x - cx)) / 1352) : base;
  }
  draw(ctx) {
    this.drawPillow(ctx); const onBed = !!this.cat && this.catShow && this.cBed > 0.5;
    const cover = () => { this.drawBlanket(ctx); if (onBed) this.drawCat(ctx); };
    if (this.edge > 0.12) { this.drawBlanket(ctx); this.hero.draw(ctx); if (onBed) this.drawCat(ctx); } else this.hero.draw(ctx, cover);
    if (this.cat && !onBed) this.drawCat(ctx);
  }
  /** Où se pose le chat : sur la couverture (au pied du lit, ou en rond sur ses jambes), ou sur son coussin par terre. */
  catSpot(which) {
    if (which === 'floor') return { x: 262, y: 708, r: 0 };
    const xc = which === 'legs' ? 258 : 304; const yL = M - this.H(xc - 26), yR = M - this.H(xc + 30); const r = Math.atan2(yR - yL, 56) * 0.8; return { x: xc, y: M - this.H(xc) + 1.5, r };
  }
  /** Le chat, à sa place du moment : sur le sol (ombre douce), en l'air pendant un saut, ou sur la couverture, dont il suit le profil. */
  drawCat(ctx) {
    if (!this.cat || !this.catShow) return; const c = this.cat, s = this.cS; let y = this.cy, r = 0;
    if (this.cBed > 0) { const x = this.cx; y = M - this.H(x) - 2.2; r = Math.atan2(M - this.H(x + 24) - (M - this.H(x - 24)), 48) * 0.8; }
    const dirS = Math.sign(this.cDir) || -1; r += -dirS * this.cTilt + Math.sin(G.t * 24) * 0.05 * this.cWig; const lift = this.cLift; const b = c.breath;
    if (this.cBed <= 0) { ctx.save(); ctx.fillStyle = 'rgba(4,4,24,0.34)'; ctx.beginPath(); ctx.ellipse(this.cx, y + 1, 30 * s * 1.3 * (1 - Math.min(0.5, lift / 160)), 4.4, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    ctx.save(); ctx.translate(this.cx, y - lift - turnHop(this.cDirTurn, 4) * s * 3); ctx.rotate(r + (this.cDirTurn > 0 ? Math.sin(Math.PI * this.cDirTurn) * 0.07 * (Math.sign(this.cDir) || -1) : 0)); ctx.scale(1 + b * 0.004, 1 + b * 0.012); c.draw(ctx, 0, 0, s, { dir: this.cDir }); ctx.restore();
  }
  /** Pose le chat tout de suite : 'foot' (pelotonné au pied du lit), 'legs' (blotti contre ses jambes), 'basket' (endormi dans son panier, par terre). Il se met à vivre (étirements, oreilles…). */
  catPlace(where) {
    const c = this.cat; if (!c) return; this.catShow = true; this.cDir = -1; this.cLift = 0; this.cTilt = 0; this.cWig = 0;
    if (where === 'basket') { this.cx = 262; this.cy = 705; this.cBed = 0; c.pose('loaf', 0.01); Object.assign(c, { eyes: 0.15, happy: 0, purr: 0.2, home: 'loaf' }); }
    else { this.cx = where === 'legs' ? 240 : 304; this.cBed = 1; this.catW = 1; c.pose(where === 'legs' ? 'sleep' : 'loaf', 0.01); Object.assign(c, { eyes: 0, happy: 1, purr: 0.3, home: where === 'legs' ? 'sleep' : 'loaf' }); }
    c.life = true;
  }
  /**
   * La soirée du chat : il rejoint le lit. from = 'door' (il arrive par la droite en marchant) ou 'basket' (il se réveille dans son panier, s'étire, vient au pied du lit).
   * Il regarde le personnage, se ramasse, saute (le matelas s'enfonce), marche sur la couverture, tourne sur lui-même, pétrit, se blottit et s'endort.
   */
  async catJourney(from = 'door') {
    const c = this.cat, h = this.hero; if (!c) return; const FY = 704; this.catShow = true; this.cBed = 0; this.cLift = 0; this.cTilt = 0; this.cWig = 0; c.life = false; c.gait = 0; c.eyes = 1; c.happy = 0; c.sleepy = 0; c.purr = 0.1;
    const dtf = () => Math.min(0.05, G.dt || 0.016); const surf = (x) => M - this.H(x) - 2.2;
    const walk = async (x1, speed = 54, gait = 1) => { const d = x1 < this.cx ? -1 : 1; this.cDir = d; c.gait = gait; await until(() => { this.cx += d * speed * dtf(); return d < 0 ? this.cx <= x1 : this.cx >= x1; }); c.gait = 0; };
    const turnTo = async (d, secs = TURN_T) => { if ((Math.sign(this.cDir) || -1) === d) return; this.cDir = d; await sleep(secs + 0.02); }; /* un vrai demi-tour (turn.js), plus un écrasement en carte */
    // 1. il arrive (ou se réveille dans son panier)
    if (from === 'basket') {
      this.cx = this.cx || 262; this.cy = 705; this.cBed = 0; c.eyes = 0.3; c.pose('loaf', 0.01); await sleep(0.4); c.eyes = 1; c.earL = 1; await sleep(0.5);
      c.pose('sit', 0.7); await sleep(0.6); c.yawn(); await sleep(1.3); c.pose('stretch', 0.9); audio.meow(true, 1.1); await sleep(1.4); c.pose('stand', 0.6); await sleep(0.5);
      await walk(352, 50); await turnTo(-1, 0.8);
    } else { this.cx = 432; this.cy = FY; this.cDir = -1; c.pose('stand', 0.01); await sleep(0.2); audio.meow(true, 1.3); await walk(360, 54); }
    // 2. il regarde le personnage ; lui sourit
    c.pose('sit', 0.6); c.turn = 1; c.look = -0.8; this.watch = true; h.smileX = Math.max(h.smileX, 0.55); h.blushX = Math.max(h.blushX || 0, 0.3); c.earL = 1; await sleep(1.1); c.earR = 1; await sleep(0.9);
    // 3. il se ramasse, la croupe qui frétille
    c.pose('crouch', 0.5); c.look = 0; await sleep(0.4); this.cWig = 1; c.lash = 1; await sleep(0.9);
    // 4. le saut : une courbe, puis l'atterrissage qui fait onduler le matelas
    const x0 = this.cx, x1 = 312, y0 = this.cy; const T = 0.8; const t0 = G.t; c.pose('air', 0.15); this.cWig = 0; let landed = false;
    await until(() => { const u = clamp((G.t - t0) / T, 0, 1); const yE = surf(x1); this.cx = lerp(x0, x1, u); this.cy = lerp(y0, yE, u); this.cLift = Math.sin(u * Math.PI) * 52; this.cTilt = lerp(0.55, -0.32, u); if (u > 0.72 && !landed) { landed = true; c.pose('crouch', 0.12); } return u >= 1; });
    this.cBed = 1; this.cLift = 0; this.cTilt = 0; this.dentV = 46; audio.fwump(0.12); haptic('soft'); c.pose('crouch', 0.1); await sleep(0.16); c.pose('stand', 0.35); await sleep(0.5);
    // 5. il marche sur la couverture, jusqu'à côté des jambes du personnage
    await walk(240, 44, 0.85);
    // 6. il tourne sur lui-même pour trouver sa place
    c.pose('knead', 0.5); c.gait = 0.5; await sleep(0.3); const tc = G.t; let t1 = false, t2 = false; await until(() => { const u = clamp((G.t - tc) / 2.8, 0, 1); if (u > 0.2 && !t1) { t1 = true; this.cDir = 1; } if (u > 0.62 && !t2) { t2 = true; this.cDir = -1; } this.cx = 240 - Math.sin(u * Math.PI) * 4; return u >= 1; }); this.cDir = -1; c.gait = 0; await sleep(0.3); /* il tourne sur lui-même en deux vrais demi-tours */
    // 7. il pétrit la couverture
    c.eyes = 0.7; c.purr = 0.7; audio.loop('purr', true, 0.35, 1); c.doKnead(2.8); c.sleepy = 0.3; let lastS = 0; await until(() => { const sn = Math.sin(c.knead); if (sn > 0 && lastS <= 0) { haptic('tick'); this.dentV += 6; } lastS = sn; return c.kneadT <= 0; });
    // 8. il se blottit contre lui et ferme les yeux
    c.pose('loaf', 1.0); c.sleepy = 0.6; await sleep(1.1); c.pose('sleep', 1.6); c.eyes = 0; c.happy = 1; c.purr = 0.4; await sleep(1.4); this.watch = false; c.home = 'sleep'; c.life = true;
  }
  drawBlanket(ctx) {
    // (même construction qu'au réveil : un profil lisse échantillonné, l'ourlet du drap, l'ombre sous les rondeurs, les plis)
    const k = easeInOut(1 - this.lie), off = 1 - easeInOut(this.cover), e = easeInOut(this.edge); const bx1 = ROOM.bed[1]; const H = this.H; const Q = this.room.quilt();
    const x0 = this.x0(); const end = bx1 + 6;
    const P = []; for (let x = x0 + 6; x <= end - 6; x += 5) P.push([x, M - H(x)]);
    let top = ''; for (let i = 1; i < P.length - 1; i++) { const m = [(P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2]; top += ` Q${N(P[i][0])} ${N(P[i][1])} ${N(m[0])} ${N(m[1])}`; }
    const pl = P[P.length - 1];
    let d = `M${N(x0 + 4)} ${M + 30} Q${N(x0 - 9)} ${N(M - H(x0) * 0.45)} ${N(x0 + 1)} ${N(M - H(x0 + 2) + 1)} Q${N(x0 + 3)} ${N(P[0][1] - 1)} ${N((P[0][0] + P[1][0]) / 2)} ${N((P[0][1] + P[1][1]) / 2)}` + top;
    d += ` L${N(pl[0])} ${N(pl[1])} Q${N(end + 2)} ${N(M - H(end - 6) + 2)} ${N(end + 3)} ${M + 6} L${N(end + 4)} ${M + 40} Q${N((x0 + end) / 2)} ${M + 47} ${N(x0 + 4)} ${M + 30} Z`;
    obj(ctx, d, { w: 1.5, seed: 54, fill: Q.fill, wash: Q.wash, wa: Q.wa });
    ctx.save(); const path = new Path2D(d); ctx.clip(path);
    // le patchwork : une pièce de couleur par petit bonheur (elle éclot avec la trace du souvenir)
    const R = this.room; GOM_ORDER.forEach((id, i) => { const a = R.a['g:' + id] || 0; if (a < 0.01) return; const [u, dy, w, hh, rot] = PATCH[i]; const px = lerp(x0 + 12, end - 8, u); const py = M - H(px) + dy; const c = Math.cos(rot), sn = Math.sin(rot);
      const q = [[-w / 2, -hh / 2], [w / 2, -hh / 2 + 0.6], [w / 2 - 0.5, hh / 2], [-w / 2 + 0.4, hh / 2 - 0.5]].map(([x, y]) => `${N(px + x * c - y * sn)} ${N(py + x * sn + y * c)}`); const pd = `M${q.join(' L')} Z`;
      ctx.save(); ctx.globalCompositeOperation = 'screen'; fill(ctx, pd, `hsl(${GOM[id]?.h ?? 40},55%,66%)`, 0.36 * a * (0.4 + 0.6 * (G.color.rose || 0)), 600 + i, 0); ctx.restore();
      stroke(ctx, pd, { w: 0.5, a: 0.3 * a, double: false, halo: 0, seed: 620 + i }); });
    const sh = ctx.createLinearGradient(0, M - 50, 0, M + 44); sh.addColorStop(0, 'rgba(160,170,255,0.07)'); sh.addColorStop(0.55, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(4,4,24,0.3)'); ctx.fillStyle = sh; ctx.fillRect(x0 - 12, M - 80, end - x0 + 30, 130);
    ctx.restore();
    const fold = (x, len, bend) => { const y = M - H(x) + 7; return `M${N(x)} ${N(y)} Q${N(x + bend)} ${N(y + len * 0.55)} ${N(x + bend * 1.6)} ${N(Math.min(M + 32, y + len))}`; };
    stroke(ctx, [fold(Math.max(x0 + 30, 166), 40, 10), fold(Math.max(x0 + 70, 246), 34, 8), fold(Math.max(x0 + 100, 300), 26, 6)].join(' '), { w: 0.9, a: 0.38, double: false, seed: 55 });
    const hemK = clamp(1 - off * 1.6, 0, 1) * (1 - k);
    if (hemK > 0.02) { const xs = []; for (let x = x0 + 2; x <= x0 + 74; x += 6) xs.push(x); const up = xs.map((x) => [x, M - H(x) + 1]), dn = xs.map((x) => [x, M - H(x) + 1 + 9 * Math.min(1, (x0 + 78 - x) / 22) + Math.sin(x * 0.3) * 0.8]).reverse();
      const hem = 'M' + up.map((q) => `${N(q[0])} ${N(q[1])}`).join(' L') + ' L' + dn.map((q) => `${N(q[0])} ${N(q[1])}`).join(' L') + ' Z';
      ctx.save(); ctx.globalAlpha = hemK; obj(ctx, hem, { w: 1.1, seed: 56, fill: '#232458', wash: Q.wash, wa: 0.22 }); ctx.restore(); }
    if (off > 0.05) { const hy = M - H(x0 + 6); const hem = `M${N(x0 - 2)} ${N(hy + 4)} Q${N(x0 + 2)} ${N(hy - 8 * off)} ${N(x0 + 16)} ${N(hy - 6 * off)} Q${N(x0 + 26)} ${N(hy - 2)} ${N(x0 + 22)} ${N(hy + 10)} Q${N(x0 + 10)} ${N(hy + 16)} ${N(x0 - 2)} ${N(hy + 4)} Z`; obj(ctx, hem, { w: 1.3, seed: 57, fill: Q.fill, wash: Q.wash, wa: Q.wa + 0.04 }); }
  }
  drawPillow(ctx) {
    const p0 = ROOM.pillow[0] - 4, p1 = ROOM.pillow[1] + 14; const hd = this.hero.head(); const sink = clamp(1 - (M - 30 - hd.y + 30) / 40, 0, 1) * clamp((hd.x - p0) / 20, 0, 1) * clamp((p1 - hd.x) / 20, 0, 1);
    const cx = clamp(hd.x, p0 + 24, p1 - 20); const dip = 7 * sink; const L = this.room.L;
    const d = `M${p0 - 2} ${M} Q${p0 - 8} ${M - 22} ${p0 + 8} ${M - 28} Q${N(cx - 30)} ${N(M - 34 - dip * 0.4)} ${N(cx - 18)} ${N(M - 30 + dip * 0.2)} Q${N(cx)} ${N(M - 24 + dip)} ${N(cx + 18)} ${N(M - 30 + dip * 0.2)} Q${N(cx + 30)} ${N(M - 33 - dip * 0.4)} ${p1 - 6} ${M - 27} Q${p1 + 6} ${M - 20} ${p1 + 2} ${M} Z`;
    obj(ctx, d, { w: 1.4, seed: 53, fill: '#1f2050', wash: L > 0.4 ? 'peche' : 'ciel', wa: lerp(0.1, 0.16, L) });
    stroke(ctx, `M${p0 + 6} ${M - 6} Q${N((p0 + p1) / 2)} ${M - 3} ${p1 - 4} ${M - 6}`, { w: 0.7, a: 0.3, double: false, halo: 0, seed: 58 });
    if (sink > 0.05) { ctx.save(); const r = ctx.createRadialGradient(hd.x + 6, M - 22, 2, hd.x + 6, M - 22, 34); r.addColorStop(0, `rgba(6,6,26,${0.4 * sink})`); r.addColorStop(1, 'rgba(6,6,26,0)'); ctx.fillStyle = r; ctx.beginPath(); ctx.ellipse(hd.x + 6, M - 20, 38, 14, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  }
}
export { PAL };
