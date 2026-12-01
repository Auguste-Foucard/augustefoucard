// TOUT CE QUE J'AVAIS — les personnages. Toujours les mêmes traits, d'une scène à l'autre.
//
// LUI (≈ 28 ans) : cheveux châtains en bataille, moustache légère, silhouette fine.
//   Pull demi-zip bleu nuit, bandoulière en cuir brun, appareil photo toujours à la main.
// ELLE (≈ 35 ans) : origine maghrébine, longs cheveux bruns lisses et détachés, regard profond,
//   grain de beauté sous l'œil, créoles dorées, bagues ; manteau brun, grosse écharpe crème.
//   Elle a quelques années de plus : des pommettes dessinées, un léger pli au coin des yeux, une
//   posture assurée.
import { P } from './bake.js';

const f2 = (n) => Math.round(n * 10) / 10;
export const LOOK = {
  ink: '#33262c',
  him: { hair: '#6e4a2f', hairDark: '#4b3120', hairLight: '#9a6c45', skin: '#f0c9ab', skinShade: '#d49f86', sweater: '#2c2f45', sweaterLight: '#454a68', strap: '#7b5236', blush: '#e6a08f' },
  her: { hair: '#2b1d1b', hairLight: '#5a3d33', skin: '#c98d66', skinShade: '#a96e52', skinLight: '#dba57d', coat: '#4a3431', coatLight: '#664843', scarf: '#efe5d6', scarfShade: '#cfc0ae', lips: '#a85a52', blush: '#d9786b', gold: '#d6a24a', strap: '#6b4532' },
};
const H = LOOK.him, E = LOOK.her, INK = LOOK.ink;

// contour « ébouriffé » : points d'une courbe fermée + bosses
function tousle(pts, amp, n, seed) {
  const r = P.rnd(seed);
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
      const nx = -(b[1] - a[1]), ny = b[0] - a[0], L = Math.hypot(nx, ny) || 1;
      const bump = (k % 2 ? 1 : -0.35) * amp * (0.5 + r());
      out.push([x + (nx / L) * bump, y + (ny / L) * bump]);
    }
  }
  let d = `M${f2(out[0][0])} ${f2(out[0][1])}`;
  for (let i = 1; i < out.length; i += 2) {
    const c = out[i], e = out[(i + 1) % out.length];
    d += ` Q${f2(c[0])} ${f2(c[1])} ${f2(e[0])} ${f2(e[1])}`;
  }
  return d + ' Z';
}
const stroke = (d, w, col) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

// ============================================================
// LUI — de dos, trois-quarts, l'appareil photo à hauteur des yeux.
// Boîte locale 700 × 760. L'écran de l'appareil (pour la visée en direct) : SCREEN.
// ============================================================
export const HIM_SCREEN = { x: 478, y: 236, w: 118, h: 74, rot: -0.06 };
export function himBack({ lowered = 0 } = {}) {
  let fill = '', ink = '', soft = '';
  // dos et épaules (pull bleu nuit)
  const back = 'M220 352 C168 368 112 396 84 452 C66 500 58 620 54 760 L640 760 C634 690 626 620 610 572 C576 474 492 398 436 364 Z';
  fill += P.wc(back, H.sweater);
  fill += P.wc('M300 420 C266 520 258 640 268 760 L140 760 C140 640 166 520 220 430 Z', '#24273b', 0.6);
  fill += P.wc('M436 368 C500 400 560 450 600 520 L560 520 C520 470 470 420 420 392 Z', H.sweaterLight, 0.5);
  ink += stroke(back, 2.4, INK);
  ink += stroke('M300 430 C286 520 280 620 290 760', 1.4, '#1c1e2c');
  // bandoulière (cuir brun) qui traverse le dos
  const strap = 'M250 360 L292 356 C380 470 470 600 560 760 L508 760 C430 610 340 480 250 360 Z';
  fill += P.wc(strap, H.strap);
  ink += stroke(strap, 1.8, INK) + stroke('M262 366 C350 480 440 610 528 758', 1, '#c79a6c');
  // col montant
  const collar = 'M218 330 C262 352 382 356 426 330 L440 374 C384 396 262 396 210 374 Z';
  fill += P.wc(collar, H.sweaterLight);
  ink += stroke(collar, 2, INK) + stroke('M222 352 C270 370 380 372 432 352', 1, '#1c1e2c');
  // nuque
  fill += P.wc('M244 284 C268 300 372 302 404 282 L418 336 C380 350 268 352 228 336 Z', H.skin);
  fill += P.wc('M250 300 C290 318 360 318 400 300 L404 316 C360 330 290 330 248 316 Z', H.skinShade, 0.6);
  // joue et oreille (il tourne la tête vers elle, à droite)
  const cheek = 'M428 222 C452 238 462 280 452 312 C444 326 428 332 414 326 L410 250 Z';
  fill += P.wc(cheek, H.skin);
  ink += stroke('M446 238 C458 268 458 296 450 314 C444 324 432 330 418 326', 2, INK);
  // barbe naissante + pointe de moustache
  soft += `<path d="M432 290 C446 296 452 306 448 316 C440 326 426 328 416 322 Z" fill="${H.hairDark}" opacity="0.28"/>`;
  ink += stroke('M446 300 C452 302 456 304 458 308', 2.2, H.hairDark);
  const ear = 'M414 214 C432 206 446 222 444 244 C442 262 430 274 416 270 C410 252 408 232 414 214 Z';
  fill += P.wc(ear, H.skin);
  fill += P.wc('M420 226 C430 224 436 236 432 248 C428 256 422 256 420 250 Z', H.skinShade, 0.7);
  ink += stroke(ear, 2, INK) + stroke('M422 228 C432 230 434 244 428 252', 1.2, INK);
  // cheveux châtains, ondulés, en bataille (plus de volume sur le dessus)
  const hairPts = [[206, 270], [188, 214], [184, 150], [200, 96], [236, 52], [292, 24], [356, 22], [408, 46], [440, 92], [450, 150], [440, 204], [420, 226], [414, 262], [372, 296], [300, 306], [238, 294]];
  const hair = tousle(hairPts, 11, 3, 17);
  fill += P.wc(hair, H.hair);
  fill += P.wc(tousle([[214, 250], [206, 196], [244, 214], [318, 244], [404, 232], [412, 262], [370, 294], [300, 302], [240, 290]], 8, 2, 4), H.hairDark, 0.6);
  fill += P.wc(tousle([[270, 44], [350, 32], [410, 64], [438, 116], [440, 160], [410, 118], [360, 80], [300, 66]], 7, 2, 8), H.hairLight, 0.7);
  // mèches rebelles qui dépassent
  const tufts = ['M424 70 C446 62 462 70 470 86 C456 80 444 82 434 92 Z', 'M196 120 C178 112 170 98 172 84 C184 98 196 102 208 104 Z', 'M330 22 C338 6 356 0 372 6 C356 10 348 18 346 28 Z', 'M444 150 C462 156 468 172 464 186 C456 172 448 168 440 168 Z'];
  for (const t of tufts) { fill += P.wc(t, H.hair); ink += stroke(t, 1.6, INK); }
  ink += stroke(hair, 2.2, INK);
  // mèches : de grandes ondulations qui partent du sommet et retombent vers la nuque
  const r = P.rnd(5);
  for (let i = 0; i < 30; i++) {
    const sx = 230 + r() * 190, sy = 40 + r() * 60;
    const ex = sx + (sx - 318) * 0.25 + (r() - 0.5) * 30, ey = 200 + r() * 90;
    const w = (r() < 0.5 ? -1 : 1) * (14 + r() * 16);
    ink += `<path d="M${f2(sx)} ${f2(sy)} C${f2(sx + w)} ${f2(sy + 50)} ${f2(ex - w)} ${f2(ey - 60)} ${f2(ex)} ${f2(ey)}" fill="none" stroke="${i % 3 ? H.hairDark : '#2f1f16'}" stroke-width="${f2(0.9 + r() * 1.2)}" opacity="${f2(0.35 + r() * 0.4)}" stroke-linecap="round"/>`;
  }
  for (let i = 0; i < 10; i++) {
    const sx = 280 + r() * 140, sy = 40 + r() * 40;
    ink += `<path d="M${f2(sx)} ${f2(sy)} q${f2(10 + r() * 12)} ${f2(8 + r() * 10)} ${f2(4 + r() * 10)} ${f2(26 + r() * 20)}" fill="none" stroke="${H.hairLight}" stroke-width="1.4" opacity="0.7" stroke-linecap="round"/>`;
  }

  // bras droit levé (manche)
  const arm = 'M430 372 C506 392 590 452 632 532 C652 574 628 604 594 596 C566 588 556 548 548 510 C540 470 528 420 520 370 Z';
  // l'avant-bras remonte vers l'appareil
  const fore = 'M548 512 C556 450 566 380 584 322 L640 330 C630 392 616 470 600 548 Z';
  fill += P.wc(arm, H.sweater) + P.wc(fore, H.sweater);
  fill += P.wc('M560 450 C570 400 586 360 600 330 L626 334 C614 380 600 430 590 480 Z', H.sweaterLight, 0.45);
  ink += stroke(arm, 2.2, INK) + stroke('M584 322 C566 380 556 450 548 512', 2, INK) + stroke('M640 330 C630 392 616 470 600 548', 2, INK);
  // poignet côtelé
  ink += stroke('M586 334 L638 340 M588 344 L636 350', 1.2, '#1c1e2c');

  // l'appareil photo (on voit son dos et son écran)
  const cam = 'M462 222 C462 212 470 206 480 206 L520 206 L528 194 L566 194 L574 206 L628 206 C640 206 648 214 648 226 L648 320 C648 330 640 338 628 338 L482 338 C470 338 462 330 462 320 Z';
  let camF = P.wc(cam, '#232027');
  camF += P.wc('M470 214 L640 214 L640 226 L470 226 Z', '#3a3640', 0.8);
  camF += `<rect x="${HIM_SCREEN.x}" y="${HIM_SCREEN.y}" width="${HIM_SCREEN.w}" height="${HIM_SCREEN.h}" rx="4" fill="#11131a"/>`;
  camF += `<circle cx="620" cy="262" r="9" fill="#3c3842"/><circle cx="620" cy="292" r="5" fill="#3c3842"/><rect x="536" y="190" width="18" height="6" rx="2" fill="#4a4550"/>`;
  let camI = stroke(cam, 2.2, '#120f14') + stroke(`M${HIM_SCREEN.x - 4} ${HIM_SCREEN.y - 4} h${HIM_SCREEN.w + 8} v${HIM_SCREEN.h + 8} h${-HIM_SCREEN.w - 8} Z`, 1.2, '#57525e');
  // main droite autour de la poignée
  const hand = 'M632 228 C648 224 660 238 660 258 C660 290 654 318 640 334 C630 340 622 336 620 328 C626 298 628 262 632 228 Z';
  camF += P.wc(hand, H.skin) + P.wc('M650 300 C656 318 652 334 640 342 L630 338 C638 326 644 312 650 300 Z', H.skinShade, 0.7);
  camI += stroke(hand, 2, INK) + stroke('M658 256 C652 260 646 260 642 256 M659 282 C653 286 647 286 642 282 M654 306 C648 310 644 310 640 306', 1.2, INK);
  // pouce sur le dos de l'appareil
  camF += P.wc('M608 230 C618 222 634 226 634 240 C634 252 622 256 610 252 Z', H.skin);
  camI += stroke('M608 230 C618 222 634 226 634 240 C634 252 622 256 610 252 Z', 1.6, INK);
  // main gauche sous l'objectif
  const lh = 'M474 334 C486 344 512 348 534 342 C538 348 532 356 516 358 C498 360 482 354 472 344 Z';
  camF += P.wc(lh, H.skin);
  camI += stroke(lh, 1.5, INK) + stroke('M494 346 l2 10 M510 348 l1 9', 1, INK);
  // dragonne
  camI += stroke('M470 230 C440 250 430 300 452 340', 3, '#3a2a22');

  return `<g filter="url(#wc)">${fill}</g><g filter="url(#soft)">${soft}</g><g filter="url(#pencil)">${ink}</g>
          <g filter="url(#wcs)">${camF}</g><g filter="url(#pencil)">${camI}</g>`;
}

// ============================================================
// ELLE — trois-quarts, la tête tournée vers lui (vers la gauche).
// Boîte locale 420 × 640. Les expressions sont des calques séparés (yeux, sourcils, bouche).
// ============================================================
export function herBody() {
  let fill = '', ink = '';
  // manteau brun : épaules, col, manches
  const coat = 'M112 282 C78 296 56 336 46 396 L28 640 L352 640 L346 430 C342 362 328 312 300 286 C266 266 158 264 112 282 Z';
  fill += P.wc(coat, E.coat);
  fill += P.wc('M46 396 C56 336 78 296 112 282 C110 340 100 420 96 640 L28 640 Z', '#3a2826', 0.7);
  fill += P.wc('M300 286 C328 312 342 362 346 430 L348 640 L302 640 C308 520 312 400 300 286 Z', E.coatLight, 0.5);
  // col du manteau
  const lapel = 'M128 282 C150 300 160 330 158 372 L182 330 C176 306 160 288 150 278 Z';
  fill += P.wc(lapel, E.coatLight);
  ink += stroke(coat, 2.2, INK) + stroke(lapel, 1.4, '#2a1c1b');
  // bras gauche (le long du corps) et pli du coude
  ink += stroke('M104 300 C88 380 80 470 84 640', 1.6, '#2a1c1b') + stroke('M96 470 C104 480 112 482 122 478', 1.2, '#2a1c1b');
  ink += stroke('M296 300 C316 380 322 470 318 640', 1.5, '#2a1c1b');
  // bandoulière de son sac
  const strap = 'M272 286 L294 292 C252 400 172 520 98 640 L68 640 C142 520 222 400 272 286 Z';
  fill += P.wc(strap, E.strap);
  ink += stroke(strap, 1.6, INK);
  // cheveux, partie arrière : longs, lisses, qui tombent sur le dos et l'épaule
  const backHair = 'M138 90 C170 40 262 36 290 104 C310 150 312 230 322 310 C330 380 344 440 336 500 C318 526 276 534 248 520 C256 470 254 400 246 330 C240 280 232 240 226 210 C216 160 190 120 138 90 Z';
  fill += P.wc(backHair, E.hair);
  fill += P.wc('M262 140 C282 200 290 300 300 400 C304 450 310 480 306 500 C292 440 280 330 262 140 Z', E.hairLight, 0.5);
  ink += stroke('M290 104 C310 150 312 230 322 310 C330 380 344 440 336 500 C318 526 276 534 248 520', 1.6, INK);
  for (let i = 0; i < 9; i++) ink += `<path d="M${f2(262 + i * 6)} 150 C${f2(270 + i * 6)} 260 ${f2(274 + i * 7)} 380 ${f2(266 + i * 8)} 510" fill="none" stroke="${i % 3 ? '#120a09' : E.hairLight}" stroke-width="1" opacity="0.5"/>`;
  // cou
  fill += P.wc('M172 196 C176 222 176 246 172 262 L232 262 C226 240 224 214 226 188 Z', E.skin);
  fill += P.wc('M174 204 C192 214 214 212 226 196 L226 222 C210 232 188 230 174 222 Z', E.skinShade, 0.7);
  // grosse écharpe crème, nouée lâchement
  const scarf = 'M138 236 C160 206 244 200 280 228 C302 250 298 290 266 304 C230 320 168 316 140 294 C124 278 124 252 138 236 Z';
  const fold = 'M150 254 C180 270 240 272 274 250 C280 268 270 284 252 290 C214 302 170 296 148 280 Z';
  const scarfEnd = 'M164 290 C146 330 140 382 150 432 C162 446 206 448 222 432 C214 388 216 340 228 300 Z';
  fill += P.wc(scarfEnd, E.scarf) + P.wc(scarf, E.scarf) + P.wc(fold, E.scarfShade, 0.55);
  fill += P.wc('M150 300 C140 340 140 390 150 432 C156 400 160 350 172 304 Z', E.scarfShade, 0.6);
  ink += stroke(scarf, 2, INK) + stroke(scarfEnd, 2, INK) + stroke('M150 254 C180 270 240 272 274 250', 1.3, '#a89785');
  const r = P.rnd(12);
  // côtes de la maille
  for (let i = 0; i < 26; i++) { const x = 144 + r() * 130, y = 222 + r() * 80; ink += `<path d="M${f2(x)} ${f2(y)} q3 6 0 12 q-3 6 0 12" fill="none" stroke="#b7a692" stroke-width="1.2" opacity="0.75"/>`; }
  for (let i = 0; i < 10; i++) { const y = 304 + i * 13; ink += `<path d="M${f2(158 + i * 0.6)} ${f2(y)} q28 5 56 0" fill="none" stroke="#b7a692" stroke-width="1.2" opacity="0.7"/>`; }
  for (let i = 0; i < 11; i++) ink += stroke(`M${f2(156 + i * 6)} 436 l${f2((r() - 0.5) * 5)} 18`, 1.4, '#c9b9a4');
  return `<g filter="url(#wc)">${fill}</g><g filter="url(#pencil)">${ink}</g>`;
}

export function herHead() {
  let fill = '', ink = '', soft = '';
  // visage
  const face = 'M140 98 C131 116 128 136 132 152 C135 166 140 178 150 189 C160 200 172 206 184 205 C201 203 216 191 224 171 C229 151 229 121 224 101 C206 80 166 78 140 98 Z';
  fill += P.wc(face, E.skin);
  // modelé : ombre côté joue droite, lumière sur la pommette gauche
  fill += P.wc('M206 112 C222 120 226 150 222 172 C214 190 200 200 186 204 C204 184 212 150 206 112 Z', E.skinShade, 0.55);
  fill += P.wc('M142 128 C150 124 160 130 160 140 C156 148 146 148 140 142 Z', E.skinLight, 0.55);
  ink += stroke('M140 98 C131 116 128 136 132 152 C135 166 140 178 150 189 C160 200 172 206 184 205 C201 203 216 191 224 171', 2, INK);
  // nez
  ink += stroke('M160 124 C158 138 152 150 149 160 C152 164 158 165 163 162', 1.6, INK);
  soft += `<ellipse cx="203" cy="160" rx="15" ry="8" fill="${E.blush}" opacity="0.35"/><ellipse cx="146" cy="158" rx="7" ry="5" fill="${E.blush}" opacity="0.25"/>`;
  ink += stroke('M196 166 C200 172 200 178 196 184', 0.9, '#8a5a47');
  ink += stroke('M204 130 C212 136 216 144 216 152', 0.8, '#a06a52');
  // grain de beauté
  ink += `<circle cx="203" cy="149" r="1.9" fill="#3a2420"/>`;
  // cheveux devant : raie sur le côté, une mèche qui encadre le visage
  const top = 'M126 134 C118 84 154 46 202 44 C250 42 278 74 282 118 C262 96 238 86 214 86 C190 88 170 98 156 108 C146 116 136 124 126 134 Z';
  const lock = 'M138 100 C120 136 116 190 122 248 C126 284 134 318 146 346 C152 352 160 350 162 342 C150 304 144 252 145 196 C146 156 150 124 158 106 Z';
  const right = 'M224 98 C236 124 240 160 234 196 C230 226 240 256 254 274 C262 270 266 262 264 254 C254 226 254 196 258 160 C262 128 252 102 236 88 Z';
  fill += P.wc(top, E.hair) + P.wc(lock, E.hair) + P.wc(right, E.hair);
  fill += P.wc('M168 66 C196 58 236 62 256 84 C236 76 208 74 186 80 Z', E.hairLight, 0.7);
  ink += stroke(top, 1.8, INK) + stroke(lock, 1.6, INK);
  const r = P.rnd(3);
  for (let i = 0; i < 16; i++) { const x = 136 + r() * 18; ink += `<path d="M${f2(x + 10)} ${f2(110 + r() * 10)} C${f2(x - 4)} 170 ${f2(x - 2)} 240 ${f2(x + 6)} ${f2(290 + r() * 30)}" fill="none" stroke="${i % 2 ? '#120a09' : E.hairLight}" stroke-width="1" opacity="0.55"/>`; }
  for (let i = 0; i < 14; i++) { const x = 160 + i * 7; ink += `<path d="M${f2(x)} ${f2(62 + r() * 6)} Q${f2(x + 24)} ${f2(70 + r() * 10)} ${f2(x + 40 + r() * 20)} ${f2(96 + r() * 10)}" fill="none" stroke="${i % 3 ? '#120a09' : E.hairLight}" stroke-width="1" opacity="0.5"/>`; }
  // créole dorée
  ink += `<circle cx="236" cy="190" r="9" fill="none" stroke="${E.gold}" stroke-width="2.6"/>`;
  return `<g filter="url(#wc)">${fill}</g><g filter="url(#soft)">${soft}</g><g filter="url(#pencil)">${ink}</g>`;
}

// Expressions : yeux / sourcils / bouche
export function herFace(expr = 'neutral') {
  let s = '', fill = '';
  const brow = (d, w = 3.4) => `<path d="${d}" fill="none" stroke="#24150f" stroke-width="${w}" stroke-linecap="round"/>`;
  const eyeOpen = (cx, cy, w, look = -0.35, lid = 0) => {
    const h = w * 0.42;
    let e = `<path d="M${f2(cx - w / 2)} ${f2(cy)} Q${f2(cx)} ${f2(cy - h)} ${f2(cx + w / 2)} ${f2(cy - 1)} Q${f2(cx)} ${f2(cy + h * 0.6)} ${f2(cx - w / 2)} ${f2(cy)} Z" fill="#f6ede4"/>`;
    e += `<circle cx="${f2(cx + look * w * 0.35)}" cy="${f2(cy - 0.5)}" r="${f2(w * 0.26)}" fill="#2a1914"/>`;
    e += `<circle cx="${f2(cx + look * w * 0.35 + 1.5)}" cy="${f2(cy - 2)}" r="1.2" fill="#fff"/>`;
    if (lid) e += `<path d="M${f2(cx - w / 2 - 1)} ${f2(cy)} Q${f2(cx)} ${f2(cy - h - 1)} ${f2(cx + w / 2 + 1)} ${f2(cy - 1)} L${f2(cx + w / 2 + 1)} ${f2(cy - h * (1 - lid) * 0.2)} Q${f2(cx)} ${f2(cy - h * (1 - lid) + 2)} ${f2(cx - w / 2 - 1)} ${f2(cy)} Z" fill="${E.skin}"/>`;
    e += `<path d="M${f2(cx - w / 2 - 2)} ${f2(cy + 0.5)} Q${f2(cx)} ${f2(cy - h - 1.5)} ${f2(cx + w / 2 + 2)} ${f2(cy - 1.5)}" fill="none" stroke="#1a0e0b" stroke-width="2.6" stroke-linecap="round"/>`;
    e += `<path d="M${f2(cx + w / 2)} ${f2(cy - 1.5)} l4 -3" stroke="#1a0e0b" stroke-width="1.6" stroke-linecap="round"/>`;
    e += `<path d="M${f2(cx - w / 2 + 3)} ${f2(cy + h * 0.55)} Q${f2(cx)} ${f2(cy + h * 0.75)} ${f2(cx + w / 2 - 2)} ${f2(cy + h * 0.35)}" fill="none" stroke="#7b5040" stroke-width="0.9" opacity="0.8"/>`;
    // pli de paupière
    e += `<path d="M${f2(cx - w / 2 + 2)} ${f2(cy - h - 3)} Q${f2(cx)} ${f2(cy - h - 7)} ${f2(cx + w / 2)} ${f2(cy - h - 2)}" fill="none" stroke="#8a5a47" stroke-width="0.9" opacity="0.7"/>`;
    return e;
  };
  const eyeClosed = (cx, cy, w) => `<path d="M${f2(cx - w / 2)} ${f2(cy)} Q${f2(cx)} ${f2(cy - w * 0.32)} ${f2(cx + w / 2)} ${f2(cy)}" fill="none" stroke="#1a0e0b" stroke-width="2.6" stroke-linecap="round"/><path d="M${f2(cx + w / 2)} ${f2(cy)} l4 1 M${f2(cx + w / 2 - 3)} ${f2(cy - 2)} l4 -1" stroke="#1a0e0b" stroke-width="1.4" stroke-linecap="round"/>
     <path d="M${f2(cx - w / 2 + 2)} ${f2(cy + 5)} Q${f2(cx)} ${f2(cy + 8)} ${f2(cx + w / 2 - 2)} ${f2(cy + 4)}" fill="none" stroke="#9a6650" stroke-width="0.9" opacity="0.8"/>`;
  const lowered = (cx, cy, w) => `<path d="M${f2(cx - w / 2)} ${f2(cy - 1)} Q${f2(cx)} ${f2(cy + w * 0.12)} ${f2(cx + w / 2)} ${f2(cy - 1)}" fill="none" stroke="#1a0e0b" stroke-width="2.6" stroke-linecap="round"/><path d="M${f2(cx - w / 2 + 2)} ${f2(cy - 4)} Q${f2(cx)} ${f2(cy - 7)} ${f2(cx + w / 2)} ${f2(cy - 4)}" fill="none" stroke="#8a5a47" stroke-width="0.9"/>`;
  const lips = (smile) => {
    if (smile === 'wide') return `<path d="M160 174 Q173 189 192 173 Q176 180 160 174 Z" fill="#fff4ec"/><path d="M158 173 Q174 192 194 172" fill="none" stroke="#5e2d28" stroke-width="2" stroke-linecap="round"/><path d="M162 181 Q174 194 188 180" fill="${E.lips}" opacity="0.75"/><path d="M158 173 l-3 -3 M194 172 l3 -3" stroke="#5e2d28" stroke-width="1.4" stroke-linecap="round"/>`;
    if (smile === 'soft') return `<path d="M160 175 Q172 171 189 174 Q176 186 160 175 Z" fill="${E.lips}" opacity="0.9"/><path d="M159 175 Q174 182 190 173" fill="none" stroke="#5e2d28" stroke-width="1.8" stroke-linecap="round"/><path d="M190 173 l3 -2" stroke="#5e2d28" stroke-width="1.3"/>`;
    if (smile === 'sad') return `<path d="M161 178 Q174 174 188 178 Q176 185 161 178 Z" fill="${E.lips}" opacity="0.85"/><path d="M160 178 Q174 174 189 179" fill="none" stroke="#5e2d28" stroke-width="1.8" stroke-linecap="round"/>`;
    return `<path d="M161 176 Q174 172 188 175 Q176 184 161 176 Z" fill="${E.lips}" opacity="0.9"/><path d="M160 176 Q174 179 189 175" fill="none" stroke="#5e2d28" stroke-width="1.8" stroke-linecap="round"/>`;
  };
  switch (expr) {
    case 'smile': // yeux fermés, grand sourire
      s += brow('M138 116 Q148 109 160 113') + brow('M176 113 Q192 105 210 112');
      s += eyeClosed(151, 136, 16) + eyeClosed(191, 137, 24) + lips('wide');
      break;
    case 'look': // elle le regarde, un sourire en coin
      s += brow('M138 117 Q148 111 160 115') + brow('M176 115 Q192 108 210 114');
      s += eyeOpen(151, 135, 15, -0.1) + eyeOpen(191, 136, 23, -0.15) + lips('soft');
      break;
    case 'away': // elle regarde ailleurs (la rue, les lumières)
      s += brow('M138 118 Q148 113 160 116') + brow('M176 116 Q192 111 210 116');
      s += eyeOpen(151, 135, 15, -0.75) + eyeOpen(191, 136, 23, -0.7) + lips('neutral');
      break;
    case 'up': // elle regarde les lumières, émerveillée
      s += brow('M138 116 Q148 110 160 114') + brow('M176 114 Q192 107 210 113');
      s += eyeOpen(151, 135, 15, -0.85) + eyeOpen(191, 136, 23, -0.8) + lips('soft');
      s += `<circle cx="186" cy="131" r="1.3" fill="#fff"/><circle cx="148" cy="131" r="1" fill="#fff"/>`;
      break;
    case 'down': // elle baisse les yeux
      s += brow('M138 118 Q148 115 160 118') + brow('M176 117 Q192 112 210 118');
      s += lowered(151, 137, 15) + lowered(191, 138, 23) + lips('sad');
      break;
    case 'blink':
      s += brow('M138 118 Q148 113 160 116') + brow('M176 116 Q192 111 210 116');
      s += lowered(151, 136, 15) + lowered(191, 137, 23) + lips('neutral');
      break;
    default:
      s += brow('M138 118 Q148 113 160 116') + brow('M176 116 Q192 111 210 116');
      s += eyeOpen(151, 135, 15, -0.5) + eyeOpen(191, 136, 23, -0.45) + lips('neutral');
  }
  return `<g filter="url(#wcs)">${fill}${s}</g>`;
}

// ============================================================
// LES MAINS — gros plan, posées sur la balustrade.
// Boîte locale 560 × 300, main dirigée vers la droite (on retourne pour elle).
// ============================================================
function finger(x0, y0, x1, y1, w, bend = 0.06) {
  // un doigt : deux phalanges, une légère courbure, le bout arrondi
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
  const ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const mx = x0 + dx * 0.55 + nx * L * bend, my = y0 + dy * 0.55 + ny * L * bend;
  const t = w * 0.4;
  return `M${f2(x0 + nx * w / 2)} ${f2(y0 + ny * w / 2)} Q${f2(mx + nx * w * 0.48)} ${f2(my + ny * w * 0.48)} ${f2(x1 + nx * t - ux * t)} ${f2(y1 + ny * t - uy * t)} Q${f2(x1 + ux * t * 0.9)} ${f2(y1 + uy * t * 0.9)} ${f2(x1 - nx * t - ux * t)} ${f2(y1 - ny * t - uy * t)} Q${f2(mx - nx * w * 0.5)} ${f2(my - ny * w * 0.5)} ${f2(x0 - nx * w / 2)} ${f2(y0 - ny * w / 2)} Z`;
}
// La main posée à plat, doigts vers la droite. Le pouce est du côté lointain (en haut), l'auriculaire au plus près.
export function hand({ who = 'him' } = {}) {
  const her = who === 'her';
  const skin = her ? E.skin : H.skin, shade = her ? E.skinShade : H.skinShade, light = her ? E.skinLight : '#f8dcc4';
  const k = her ? 0.94 : 1; // ses mains à elle sont un peu plus fines
  let fill = '', ink = '';
  const sleeve = her
    ? 'M-460 132 C-200 110 60 108 196 120 C214 156 216 212 200 250 C100 266 -200 268 -460 264 Z'
    : 'M-460 140 C-200 120 60 116 186 128 C202 160 204 210 190 244 C100 260 -200 264 -460 260 Z';
  // pouce, côté lointain : on n'en voit que le dessus
  const thumb = finger(270, 132, 336, 114, 30 * k, -0.12);
  fill += P.wc(thumb, shade);
  ink += stroke(thumb, 1.7, INK);
  // dos de la main
  const back = 'M172 132 C224 118 292 116 338 128 C356 148 356 204 340 234 C300 246 232 248 178 240 Z';
  fill += P.wc(back, skin);
  fill += P.wc('M182 214 C240 230 300 232 344 220 C340 232 300 246 232 248 C206 246 188 244 178 240 Z', shade, 0.6);
  fill += P.wc('M196 130 C240 122 296 122 330 130 C300 136 240 138 200 142 Z', light, 0.6);
  ink += stroke('M172 132 C224 118 292 116 338 128 M340 234 C300 246 232 248 178 240', 1.8, INK);
  // tendons
  for (let i = 0; i < 4; i++) ink += stroke(`M${208 + i * 3} ${150 + i * 22} C${256} ${146 + i * 22} ${300} ${144 + i * 24} ${334} ${144 + i * 26}`, 0.8, shade);
  // doigts : de l'index (loin, en haut) à l'auriculaire (près, en bas)
  const F = [
    [334, 140, 440 * k + 334 * (1 - k), 132, 24],
    [342, 162, 466 * k + 342 * (1 - k), 160, 26],
    [340, 186, 452 * k + 340 * (1 - k), 191, 25],
    [330, 212, 414 * k + 330 * (1 - k), 222, 21],
  ];
  F.forEach(([x0, y0, x1, y1, w], i) => {
    const d = finger(x0, y0, x1, y1, w * k, 0.05);
    fill += P.wc(d, skin);
    fill += P.wc(finger(x0 + 6, y0 + w * 0.22, x1 - 6, y1 + w * 0.18, w * k * 0.45, 0.05), shade, 0.45);
    ink += stroke(d, 1.7, INK);
    // pli de la phalange
    const px = x0 + (x1 - x0) * 0.5, py = y0 + (y1 - y0) * 0.5;
    ink += stroke(`M${f2(px)} ${f2(py - w * 0.32)} q-3 ${f2(w * 0.32)} 0 ${f2(w * 0.62)}`, 0.9, '#9a6650');
    // ongle
    const nx = x0 + (x1 - x0) * 0.86, ny = y0 + (y1 - y0) * 0.86;
    ink += `<rect x="${f2(nx - w * 0.3)}" y="${f2(ny - w * 0.28)}" width="${f2(w * 0.52)}" height="${f2(w * 0.5)}" rx="${f2(w * 0.24)}" fill="${her ? '#e4b39f' : '#f6e0d2'}" opacity="0.85"/>`;
    // jointure
    ink += stroke(`M${f2(x0 - 4)} ${f2(y0 - w * 0.3)} q6 ${f2(w * 0.3)} 0 ${f2(w * 0.6)}`, 0.9, '#a77560');
  });
  if (her) {
    // bagues dorées (majeur et annulaire)
    ink += `<path d="M396 148 q5 13 0 26" fill="none" stroke="${E.gold}" stroke-width="4.5" stroke-linecap="round"/>`;
    ink += `<path d="M386 176 q5 12 0 25" fill="none" stroke="${E.gold}" stroke-width="3.6" stroke-linecap="round"/>`;
  }
  fill += P.wc(sleeve, her ? E.scarf : H.sweater);
  if (her) { const r = P.rnd(4); for (let i = 0; i < 40; i++) ink += `<path d="M${f2(-440 + r() * 620)} ${f2(130 + r() * 110)} q3 6 0 12" fill="none" stroke="#b7a692" stroke-width="1.3"/>`; ink += stroke('M196 120 C212 158 214 212 200 250', 2, '#a89785'); }
  else ink += stroke('M150 132 C160 166 160 210 150 248 M166 130 C176 166 176 210 166 246 M-300 190 C-150 182 0 182 120 188', 1.2, '#1c1e2c');
  ink += stroke(sleeve, 2, INK);
  return `<g filter="url(#wc)">${fill}</g><g filter="url(#pencil)">${ink}</g>`;
}

