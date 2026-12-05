/* --------------------------------------------------------------------------
   Décors : devanture (écran d'accueil), intérieur (partie), machine à espresso,
   suspensions, sachet du joueur.
   La devanture reprend l'architecture du dessin du menu 57 Grains : bandeau
   à petits reliefs, double porte vitrée avec imposte et panneau « OPEN »,
   grande vitrine avec deux suspensions, soubassement à panneaux, trottoir
   en légère perspective.
   -------------------------------------------------------------------------- */
import { seed, rnd, jit, f, hl, hrect, rectFill, smooth, curly, ellipsePts, hellipse, circle, P, G } from './kit.js';
import { barista, BARISTA_VB, clientReader, clientSipper } from './characters.js';
import { bouquet, shelfBag, leaf, espressoCup, steam } from './objects.js';

const nest = (vb, inner, x, y, w, attrs = '') => {
  const [, , vw, vh] = vb.split(' ').map(Number);
  const s = w / vw;
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s * 1000) / 1000})"${attrs ? ' ' + attrs : ''}>${inner}</g>`;
};

/* ------------------------------ Suspension ------------------------------ */
/** Suspension dôme (comme dans la vitrine du menu). Origine : point d'accroche. */
export function lamp(cord = 30, w = 26) {
  seed(700 + cord);
  const h = w * 0.36;
  const y = cord;
  return (
    P(`M0 0L${f(jit(0.3))} ${y}`, 'k') +
    P(`M-2.4 ${y}h4.8v3h-4.8z`, 'kp') +
    P(`M${f(-w / 2)} ${f(y + 3 + h)}Q${f(-w / 2 + 1)} ${f(y + 3)} 0 ${f(y + 2.6)}Q${f(w / 2 - 1)} ${f(y + 3)} ${f(w / 2)} ${f(y + 3 + h)}Z`, 'kp') +
    P(`M-3.6 ${f(y + 3.4 + h)}Q0 ${f(y + 7.4 + h)} 3.6 ${f(y + 3.4 + h)}`, 'k') +
    P(hl(-w / 2 - 1, y + 3 + h, w / 2 + 1, y + 3 + h, { ov: 0.4, bow: 0.2 }), 'k')
  );
}

/* ------------------------------ Devanture ------------------------------ */
/* Repère 0 0 360 300. Chaque bloc est un groupe pour l'intro « dessinée ».  */
export const FRONT_VB = '0 0 360 300';
export function storefront() {
  seed(11);
  const L = (x1, y1, x2, y2, o) => hl(x1, y1, x2, y2, o);
  // bandeau supérieur (corniche) — reliefs en biais comme sur le menu
  let cornice = P(L(22, 24, 338, 24)) + P(L(26, 30.6, 334, 30.6)) + P(L(22, 24, 22, 30.6, { ov: 0.4 })) + P(L(338, 24, 338, 30.6, { ov: 0.4 }));
  cornice += P(L(26, 30.6, 26, 46)) + P(L(334, 30.6, 334, 46)) + P(L(26, 46, 334, 46));
  for (const x of [84, 156, 228, 296]) cornice += P(L(x, 24.6, x + 3, 30.2, { ov: 0.2 }), 's');
  cornice += P(L(30, 34, 330, 34, { bow: 0.3 }), 's');

  // pilastres
  let pil = '';
  for (const [x, w] of [[30, 12], [318, 12], [119, 9]]) {
    pil += P(L(x, 46, x, 246)) + P(L(x + w, 46, x + w, 246));
    pil += P(L(x - 1.6, 54, x + w + 1.6, 54, { ov: 0.3 })) + P(L(x - 1.6, 226, x + w + 1.6, 226, { ov: 0.3 }));
  }

  // porte double + imposte
  let door = P(hrect(46, 52, 70, 194, { ov: 1 }));
  door += P(L(46, 84, 116, 84));
  for (const y of [61, 68, 75]) door += P(L(50, y, 112, y, { ov: 0.5 }), 's');
  // battant gauche
  door += P(hrect(51, 89, 25, 104, { ov: 0.7 })) + P(hrect(51, 200, 25, 38, { ov: 0.7 }));
  door += P(L(55, 222, 72, 222, { ov: 0.3 })) + P(L(55, 225, 72, 225, { ov: 0.3 }));
  door += P(circle(76.4, 150, 1.6), 'k') + P(L(75, 150, 70.6, 150.4, { ov: 0.1 }));
  const leftLeaf = G(door, 'data-part="door"');
  // battant droit (s'ouvre de temps en temps)
  let right = `<path class="fp" d="${rectFill(81, 85, 35, 160)}"/>`;
  right += P(L(81, 85, 81, 246)) + P(hrect(86, 89, 25, 104, { ov: 0.7 })) + P(hrect(86, 200, 25, 38, { ov: 0.7 }));
  right += P(circle(84.6, 150, 1.6), 'k');
  // panneau OPEN suspendu
  right += P('M98.6 104L94 113.4M98.6 104L103.2 113.4', 's');
  right += P('M91 116.6L98.6 110L106.2 116.6V128.4H91Z', 'kc');
  right += `<text x="98.6" y="125" class="sign">OPEN</text>`;
  const doorRight = G(right, 'data-part="doorR"');
  const doorShadow = `<path class="ft" d="${rectFill(81.4, 85.4, 34.2, 160)}"/>`;

  // vitrine
  let win = `<path class="ft" d="${rectFill(138, 62, 170, 138)}" opacity=".55"/>`;
  win += P(hrect(132, 56, 182, 150, { ov: 1.2 })) + P(hrect(138, 62, 170, 138, { ov: 0.8 }));
  const winFrame = win;
  // intérieur visible : comptoir, bouquet, clients, barista
  let inside = P(L(140, 172, 306, 172, { ov: 0 }), 'k') + P(L(140, 177, 306, 177, { ov: 0 }), 's');
  for (const x of [150, 190, 232, 274]) inside += P(L(x, 177, x - 1, 199, { ov: 0 }), 's');
  inside += `<g transform="translate(224 171.4) scale(.82)">${bouquet()}</g>`;

  const reader = nest('0 0 44 52', clientReader(), 147, 128, 30, 'data-part="reader"');
  const baristaG = nest(BARISTA_VB, barista(), 262, 124, 40, 'data-part="barista"');
  const sipper = nest('0 0 44 52', clientSipper(), 180, 135, 27, 'data-part="sipper"');
  const lamps = `<g data-part="lampA" transform="translate(196 62)">${lamp(26, 25)}</g><g data-part="lampB" transform="translate(262 62)">${lamp(32, 25)}</g>`;

  // soubassement
  let riser = P(L(132, 206, 314, 206)) + P(hrect(140, 212, 80, 26, { ov: 0.6 })) + P(hrect(226, 212, 80, 26, { ov: 0.6 }));
  riser += P(circle(296, 199.6, 0), 's');
  // trottoir
  let ground = P(L(4, 247, 356, 247, { ov: 0, bow: 0.4 })) + P(hl(-4, 262, 364, 276, { ov: 0, bow: 1 }));
  ground += P(L(20, 254, 34, 254.6, { ov: 0 }), 's') + P(L(300, 255, 318, 256, { ov: 0 }), 's') + P(L(150, 268, 172, 269, { ov: 0 }), 's');
  ground += P(L(116, 246, 116, 250, { ov: 0 }), 's');

  // banc et tasse
  seed(31);
  let bench = P(hrect(218, 222, 92, 5, { ov: 0.8 }), 'kp');
  bench += P(L(222, 214, 306, 214, { ov: 0.8 })) + P(L(222, 209, 306, 209, { ov: 0.8 }));
  bench += P(L(224, 205, 224, 222)) + P(L(304, 205, 304, 222));
  bench += P(L(224, 227, 222, 258)) + P(L(304, 227, 306, 258)) + P(L(238, 227, 237, 252)) + P(L(290, 227, 291, 252));
  const cup = `<g data-part="cup" transform="translate(262 222) scale(.52)">${espressoCup()}</g><g data-part="steamHome" transform="translate(262 207)">${steam(20)}</g>`;

  // plante en pot (gauche de la porte)
  seed(41);
  let plant = P('M3 249L0.4 222H25.6L23 249Z', 'ka') + P(L(-1, 222, 27, 222, { ov: 0.6 }), 'k') + P(L(1, 227, 25, 227, { ov: 0.3 }), 's');
  let foliage = P('M13 222C12 200 15 178 12 152', 'k') + P('M13 205C20 196 24 186 25 176', 's') + P('M12.6 190C6 182 4 172 4 164', 's');
  const leaves = [
    [12, 154, -100],
    [24, 177, -60],
    [4.6, 166, -120],
    [15, 170, -30],
    [10, 182, -150],
    [19, 191, -40],
    [6, 198, -150],
    [17, 206, -20],
    [9, 212, -160],
    [22, 186, -80],
  ];
  for (const [x, y, a] of leaves) foliage += `<g transform="translate(${x} ${y}) rotate(${a})">${leaf(10 + rnd() * 3, 'kp')}</g>`;
  const plantG = G(plant + G(foliage, 'data-part="foliage"'), 'data-part="plant"');

  return {
    cornice: G(cornice, 'data-draw="1"'),
    pillars: G(pil, 'data-draw="2"'),
    door: G(doorShadow + leftLeaf + doorRight, 'data-draw="3"'),
    window: G(winFrame + lamps + inside + reader + sipper + baristaG, 'data-draw="4"'),
    riser: G(riser, 'data-draw="5"'),
    ground: G(ground, 'data-draw="0"'),
    bench: G(bench + cup, 'data-draw="6"'),
    plant: G(plantG, 'data-draw="7"'),
  };
}

/* ------------------------------ Machine à espresso ------------------------------ */
/* Repère : base au centre (0,0), largeur ~124, hauteur ~110. Calques nommés.       */
export function espressoMachine() {
  seed(800);
  const L = hl;
  let body = P(rectFill(-58, -100, 116, 52, 5), 'kp');
  body += P(L(-58, -88, 58, -88, { ov: 0.3 }), 's');
  // plaque avant : deux manomètres et le « 57 »
  body += P(circle(-20, -72, 6.4), 'kp') + P('M-20 -72L-16.8 -75.6', 'k') + P(circle(20, -72, 6.4), 'kp') + P('M20 -72L16.6 -75', 'k');
  body += `<text x="0" y="-57" class="mach">57</text>`;
  // tasses chauffées sur le dessus
  let tops = '';
  for (const x of [-38, -22, 22, 38]) tops += P(`M${x - 6} -100L${x - 5} -108H${x + 5}L${x + 6} -100`, 'kc');
  // bandeau des groupes + montants
  let frame = P(rectFill(-60, -48, 120, 8, 2), 'kt');
  frame += P(L(-55, -40, -55, -2, { ov: 0.3 }), 'k') + P(L(55, -40, 55, -2, { ov: 0.3 }), 'k');
  // groupes + porte-filtres
  const group = (x) => P(`M${x - 9} -40V-36H${x + 9}V-40`, 'k') + P(`M${x - 8} -36L${x - 6} -30H${x + 6}L${x + 8} -36`, 'kp') + P(`M${x + 6} -33L${x + 21} -34.6`, 'k') + P(`M${x - 3} -30v2M${x + 3} -30v2`, 's');
  const groups = group(-24) + group(24);
  // égouttoir
  const tray = P(rectFill(-56, -4, 112, 5, 1.5), 'kt') + P('M-48 -1.6H48', 's');
  // buse vapeur
  const wand = P('M58 -82C70 -78 71 -56 64 -40', 'k') + P('M54 -84h8', 'k');
  const feet = P('M-50 1v3M50 1v3', 'k');
  // flux de café (animé à la victoire)
  const pour = `<g data-part="pour" opacity="0"><path class="cl" d="M-26.4 -28V-4"/><path class="cl" d="M-21.6 -28V-4"/></g>`;
  return G(body + tops, 'data-part="mbody"') + frame + groups + tray + wand + feet + pour;
}

/* ------------------------------ Intérieur (partie) ------------------------------ */
/**
 * Intérieur du café, dessiné pour les dimensions réelles de l'écran.
 * W,H en px CSS ; counterY : dessus du comptoir (là où roule le sachet).
 */
export function interior(W, H, counterY, hudH) {
  seed(1200);
  const out = {};
  const L = (x1, y1, x2, y2, o) => hl(x1, y1, x2, y2, o);
  const backY = Math.max(hudH + 150, counterY - Math.min(250, H * 0.3));
  // mur du fond : plinthe, frise
  let wall = P(L(-4, backY + 62, W + 4, backY + 62, { ov: 0 }), 's');
  // petite affiche « Menu » encadrée (clin d'œil au menu du café)
  const px = W * 0.08;
  const py = hudH + 52;
  const pw = Math.min(64, W * 0.17);
  const ph = pw * 1.32;
  wall += P(hrect(px, py, pw, ph, { ov: 0.8 }), 'kp') + P(hrect(px + 4, py + 4, pw - 8, ph - 8, { ov: 0.4 }), 's');
  wall += `<text x="${f(px + 9)}" y="${f(py + 18)}" class="mini-menu" style="font-size:${f(pw * 0.2)}px">Menu</text>`;
  wall += `<g transform="translate(${f(px + pw * 0.18)} ${f(py + ph * 0.42)}) scale(${f(pw / 360 * 0.64 * 1000) / 1000})">${P(hrect(0, 0, 360, 150, { ov: 4 }), 'k')}${P(hrect(30, 10, 80, 140, { ov: 4 }), 'k')}${P(hrect(140, 20, 200, 100, { ov: 4 }), 'k')}</g>`;
  wall += `<text x="${f(px + pw * 0.16)}" y="${f(py + ph - 10)}" class="mini-logo" style="font-size:${f(pw * 0.2)}px">grains</text>`;
  // ardoise (carte)
  const bw = Math.min(118, W * 0.33);
  const bx = W - bw - W * 0.07;
  const by = hudH + 46;
  wall += P(hrect(bx, by, bw, bw * 0.78, { ov: 1 }), 'kp');
  const items = ['Espresso', 'Cappuccino', 'Cookie', 'Brownie tahini', 'Scone'];
  items.forEach((t, i) => {
    wall += `<text x="${f(bx + 9)}" y="${f(by + 17 + i * bw * 0.13)}" class="board" style="font-size:${f(bw * 0.085)}px">${t}</text>`;
    wall += P(L(bx + bw - 22, by + 14 + i * bw * 0.13, bx + bw - 10, by + 14 + i * bw * 0.13, { ov: 0.3, bow: 0.2 }), 's');
  });
  out.wall = wall;

  // étagère + sachets + plante retombante
  const sx0 = W * 0.06;
  const sx1 = W * 0.52;
  let shelf = P(L(sx0, backY, sx1, backY, { ov: 1 }), 'k') + P(L(sx0, backY + 4, sx1, backY + 4, { ov: 0.6 }), 's');
  shelf += P(L(sx0 + 10, backY + 4, sx0 + 16, backY + 14, { ov: 0.2 }), 's') + P(L(sx1 - 10, backY + 4, sx1 - 16, backY + 14, { ov: 0.2 }), 's');
  const bags = [
    [sx0 + 24, 26, 36, 'kp', 'kc'],
    [sx0 + 52, 24, 30, 'kt', 'kp'],
    [sx0 + 80, 28, 40, 'kp', 'ka'],
  ];
  bags.forEach(([x, w, h, a, b], i) => (shelf += `<g transform="translate(${f(x)} ${f(backY)})">${shelfBag(w, h, a, b, i + 1)}</g>`));
  // pile de tasses
  const cx = sx0 + 112;
  if (cx + 16 < sx1) {
    for (let i = 0; i < 3; i++) shelf += P(`M${f(cx - 9 + i * 0.6)} ${f(backY - i * 7)}L${f(cx - 8 + i * 0.6)} ${f(backY - 7 - i * 7)}H${f(cx + 8 + i * 0.6)}L${f(cx + 9 + i * 0.6)} ${f(backY - i * 7)}`, 'kp');
  }
  out.shelf = shelf;
  // plante suspendue à l'étagère (animée)
  seed(1250);
  const ppx = sx1 - 30;
  let hang = P(`M${f(ppx - 9)} ${f(backY)}L${f(ppx - 7)} ${f(backY - 15)}H${f(ppx + 7)}L${f(ppx + 9)} ${f(backY)}Z`, 'ka');
  let vine = P(smooth([[ppx - 4, backY], [ppx - 8, backY + 20], [ppx - 3, backY + 42], [ppx - 9, backY + 60]], false), 's');
  vine += P(smooth([[ppx + 4, backY], [ppx + 9, backY + 16], [ppx + 5, backY + 32]], false), 's');
  for (const [dx, dy, a] of [[-8, 18, 160], [-3, 30, 20], [-7, 44, 170], [-4, 56, 30], [8, 14, 30], [6, 28, 150]]) vine += `<g transform="translate(${f(ppx + dx)} ${f(backY + dy)}) rotate(${a})">${leaf(9, 'kp')}</g>`;
  for (const [dx, a] of [[-10, -120], [-2, -70], [7, -40], [-6, -100]]) hang += `<g transform="translate(${f(ppx + dx)} ${f(backY - 14)}) rotate(${a})">${leaf(9, 'kp')}</g>`;
  out.vine = { pivot: [ppx, backY], svg: vine };
  out.pot = hang;

  // comptoir du fond + machine
  const bcY = counterY - Math.min(46, H * 0.055);
  out.backCounter = P(L(W * 0.48, bcY, W + 4, bcY, { ov: 0 }), 'k');
  const mw = Math.min(124, W * 0.34);
  out.machine = { x: W - mw / 2 - W * 0.05, y: bcY, scale: mw / 124 };
  // barista
  const bw2 = Math.min(76, W * 0.2);
  out.barista = { x: W * 0.48 - bw2 / 2, y: counterY - bw2 * (92 / 80) + 2, w: bw2 };

  // rail de plafond juste sous le bandeau d'informations, suspensions accrochées
  out.rail = P(L(-4, hudH + 6, W + 4, hudH + 6, { ov: 0 }), 's');
  out.lamps = [
    { x: W * 0.385, y: hudH + 6, cord: Math.min(96, H * 0.1), w: 40 },
    { x: W * 0.525, y: hudH + 6, cord: Math.min(52, H * 0.055), w: 32 },
  ];

  // comptoir avant : plateau + façade à panneaux (même vocabulaire que la devanture)
  seed(1300);
  let counter = `<path class="fp" d="${rectFill(-4, counterY, W + 8, H - counterY + 4)}"/>`;
  counter += P(L(-4, counterY, W + 4, counterY, { ov: 0 }), 'k');
  counter += P(L(-4, counterY + 7, W + 4, counterY + 7, { ov: 0 }), 'k');
  const floorY = H - 6;
  const top = counterY + 16;
  const bot = floorY - 26;
  const n = Math.max(2, Math.round(W / 150));
  const panW = (W - 20 - (n - 1) * 10) / n;
  for (let i = 0; i < n; i++) {
    const x = 10 + i * (panW + 10);
    counter += P(hrect(x, top, panW, bot - top, { ov: 0.8 }), "s");
    counter += P(hrect(x + 6, top + 6, panW - 12, bot - top - 12, { ov: 0.5 }), "s");
  }
  counter += P(L(-4, floorY - 18, W + 4, floorY - 18, { ov: 0 }), 'k');
  out.counter = counter;
  out.floorY = floorY - 18;
  return out;
}

/* ------------------------------ Sachet du joueur ------------------------------ */
/* Repère : -50 -122 100 128, fond du sachet en y=0, ouverture en y≈-104.        */
export const BAG_VB = '-50 -126 100 130';
export function playerBag(pal) {
  seed(1400);
  const lip = 'M-38 -102Q0 -95.6 38 -102';
  const inner = `<path class="kt" d="M-38 -102Q0 -110 38 -102Q0 -95.6 -38 -102Z"/><path class="fo" d="M-30 -101.6Q0 -107 30 -101.6Q0 -97.6 -30 -101.6Z" opacity=".55"/>`;
  // grains qui dépassent quand le sachet est plein
  let heap = '';
  const hb = [
    [-24, -104, 20],
    [-12, -108, -30],
    [0, -110, 50],
    [12, -107, -10],
    [24, -104, 30],
    [-6, -103, 80],
    [7, -103, -60],
    [-18, -101, 10],
    [18, -101, -40],
  ];
  hb.forEach(([x, y, a], i) => {
    seed(1410 + i);
    heap += `<g transform="translate(${x} ${y}) rotate(${a}) scale(.46)"><path class="bf" d="${smooth(ellipsePts(0, 0, 10, 13, 9, 0.4), true)}"/><path class="wl" d="M1 -10C-4 -3 4 3 -1 10"/></g>`;
  });
  seed(1401);
  const body = `M-38 -102L-36.4 -6Q-36 0 -30 0H30Q36 0 36.4 -6L38 -102Q0 -95.6 -38 -102Z`;
  let front = P(body, 'kp');
  front += P(hl(-30.4, -96, -29.4, -6, { ov: 0.4 }), 's') + P(hl(30.4, -96, 29.4, -6, { ov: 0.4 }), 's');
  front += P('M-38 -102L-30.4 -96M38 -102L30.4 -96', 's');
  front += P('M-37.6 -92.6Q0 -86 37.6 -92.6', 's');
  // valve
  front += P(circle(21, -82, 3.6), 'kp') + P(circle(21, -82, 1.4), 's');
  // étiquette
  front += P(rectFill(-24, -76, 48, 58, 2), 'kc');
  front += `<text x="-15.4" y="-61" class="bag-sup">57</text><text x="-15.4" y="-50.6" class="bag-word">grains</text>`;
  // fenêtre de remplissage
  let beans = '';
  let i = 0;
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 4; col++) {
      seed(1500 + i++);
      const x = -14 + col * 9.6 + (row % 2) * 4.8 + jit(0.8);
      const y = -21 - row * 6.8 + jit(0.6);
      beans += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rnd() * 360)}) scale(.3)"><path class="bf" d="${smooth(ellipsePts(0, 0, 10, 13, 9, 0.4), true)}"/><path class="wl" d="M1 -10C-4 -3 4 3 -1 10"/></g>`;
    }
  }
  const clipId = 'bagwin' + Math.floor(Math.random() * 1e6);
  const win = `<clipPath id="${clipId}"><path d="${circle(0, -33, 12.4)}"/></clipPath><path class="ft" d="${circle(0, -33, 12.4)}"/><g clip-path="url(#${clipId})"><g data-part="fill">${beans}</g></g>${P(circle(0, -33, 12.4), 'k')}`;
  front += win;
  // fermeture (victoire) : rabat plié + pastille
  const closed = `<g data-part="closed" style="display:none">${P('M-38.6 -102L-38 -116H38L38.6 -102Q0 -95.6 -38.6 -102Z', 'kp')}${P('M-38 -109.6H38', 's')}${P(circle(0, -101, 8), 'ka')}<text x="0" y="-98" class="bag-seal">57</text></g>`;
  return `<g data-part="bagroot">${inner}<g data-part="heap" style="display:none">${heap}</g>${front}${P(lip, 'k')}${closed}</g>`;
}

export { lamp as pendant };
