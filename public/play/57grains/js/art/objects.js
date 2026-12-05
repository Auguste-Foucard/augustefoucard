/* --------------------------------------------------------------------------
   Objets : grains, gourmandises, tasses, sachets, étoiles, feuilles.
   Chaque fonction renvoie des calques SVG (chaînes) dans son propre repère,
   centrés sur (0,0) sauf mention contraire.
   -------------------------------------------------------------------------- */
import { seed, rnd, jit, f, hl, smooth, curly, ellipsePts, hellipse, circle, sparkle, P, G, mix } from './kit.js';

/* ---------- Grains ---------- */

/** Grain de café, face fendue. tone : couleur du grain. */
export function bean(s = 1, tone = null, back = false, cls = 'bf') {
  seed(100 + s);
  const pts = [
    [0, -13.6],
    [7.4, -10.6],
    [10.4, -2.5],
    [9.4, 6.8],
    [3.8, 12.9],
    [-3.2, 13.4],
    [-9.2, 7.6],
    [-10.6, -1.8],
    [-7.6, -10.4],
  ].map(([x, y]) => [x + jit(0.55), y + jit(0.55)]);
  const st = tone ? ` style="fill:${tone};stroke:${tone}"` : '';
  let out = `<path class="${cls}" d="${smooth(pts, true)}"${st}/>`;
  if (!back) {
    out += P(`M${f(1.2 + jit(0.6))} -11.4C${f(-5 + jit(1))} -4.2 ${f(5.4 + jit(1))} 3.6 ${f(-1 + jit(0.6))} 11.2`, 'wl');
  } else {
    out += P(`M-5.5 -6.5Q-6.8 0 -4.4 5.8`, 'wl', 'opacity=".75"');
  }
  return out;
}

/** Grain rare (+3) : grain tomette avec reflet. */
export function specialBean() {
  seed(171);
  return bean(7, null, false, 'ba') + P('M-7.2 -6.6Q-6.4 -10 -3.6 -11.2', 'wl', 'opacity=".9"');
}

/* ---------- Sachet (petit bonus +5 et sachets d'étagère) ---------- */

/** Petit sachet bonus (+5), centré, ~36×46. */
export function miniBag() {
  seed(203);
  const body = `M-14 -13L-15.4 17Q-15.2 20 -12 20.2L12 20.2Q15.2 20 15.4 17L14 -13Z`;
  return (
    P(body, 'kp') +
    P(hl(-14, -13, 14, -13, { ov: 0.6 }), 'k') +
    // revers plié, bord crénelé
    P(`M-14 -13L-14 -19.5L-11.2 -21.4L-8.4 -19.6L-5.6 -21.4L-2.8 -19.6L0 -21.4L2.8 -19.6L5.6 -21.4L8.4 -19.6L11.2 -21.4L14 -19.5L14 -13`, 'kp') +
    P(hl(-11, -10, -11.6, 17, { ov: 0.4 }), 's') +
    P(hl(11, -10, 11.6, 17, { ov: 0.4 }), 's') +
    // étiquette tomette + grain crème
    P(`M-9 -3.5H9V9.5H-9Z`, 'ka') +
    `<g transform="translate(0 3) rotate(-20) scale(.34)"><path class="fc" d="${smooth(ellipsePts(0, 0, 10, 13, 9, 0.3), true)}"/>${P('M1 -10C-4 -3 4 3 -1 10', 'cl')}</g>`
  );
}

/**
 * Sachet de café illustré (décor d'étagère), base en (0,0), hauteur ~h.
 * label : texte facultatif ; hue : 'paper' | 'tint' | 'taupe'.
 */
export function shelfBag(w = 30, h = 40, hue = 'kp', labelHue = 'kc', sd = 1) {
  seed(300 + sd);
  const hw = w / 2;
  const top = -h;
  const body = smooth(
    [
      [-hw + 1, top + 6],
      [-hw - 0.6, top + h * 0.45],
      [-hw + 0.4, -2],
      [0, 0.6],
      [hw - 0.4, -2],
      [hw + 0.6, top + h * 0.45],
      [hw - 1, top + 6],
    ],
    false,
    0.3,
  );
  return (
    P(body + `L${f(hw - 1)} ${f(top)}L${f(-hw + 1)} ${f(top)}Z`, hue) +
    P(hl(-hw + 1, top + 6, hw - 1, top + 6, { ov: 0.6 }), 's') +
    P(hl(-hw + 4, top + 9, -hw + 3, -4, { ov: 0.3 }), 's') +
    P(`M${f(-hw * 0.62)} ${f(top + h * 0.34)}H${f(hw * 0.62)}V${f(top + h * 0.72)}H${f(-hw * 0.62)}Z`, labelHue) +
    P(hl(-hw * 0.4, top + h * 0.47, hw * 0.4, top + h * 0.47, { ov: 0.3, bow: 0.2 }), 's') +
    P(hl(-hw * 0.3, top + h * 0.57, hw * 0.3, top + h * 0.57, { ov: 0.3, bow: 0.2 }), 's') +
    P(circle(hw * 0.5, top + h * 0.2, 1.8), 'k')
  );
}

/* ---------- Gourmandises ---------- */

export function cookie(r = 15, pal) {
  seed(410);
  const dough = mix(pal.tint, pal.taupe, 0.42);
  const pts = ellipsePts(0, 0, r, r * 0.92, 13, r * 0.06);
  let out = `<path class="kp" style="fill:${dough}" d="${smooth(pts, true)}"/>`;
  out += P(`M${f(-r * 0.55)} ${f(-r * 0.2)}q${f(r * 0.18)} ${f(-r * 0.1)} ${f(r * 0.3)} 0`, 's');
  out += P(`M${f(r * 0.2)} ${f(r * 0.48)}q${f(r * 0.15)} ${f(-r * 0.08)} ${f(r * 0.28)} ${f(r * 0.02)}`, 's');
  const chunks = [
    [-0.42, -0.5, 0.26],
    [0.3, -0.45, 0.22],
    [0.5, 0.08, 0.2],
    [-0.18, 0.06, 0.24],
    [-0.55, 0.42, 0.18],
    [0.12, 0.6, 0.17],
  ];
  for (const [x, y, s] of chunks) {
    const c = ellipsePts(x * r, y * r, s * r, s * r * 0.8, 5, s * r * 0.22, rnd() * 3);
    out += `<path class="bf" d="${smooth(c, true)}"/>`;
  }
  return out;
}

export function brownie(s = 1) {
  seed(420);
  // dessus (losange en légère perspective) + flanc
  const top = smooth([[-15, -6], [-2, -12.5], [15, -7.5], [3, 0]], true, 0.4);
  const side = `M-15 -6L-15 4Q-6 9.5 3 10.4L15 2.4L15 -7.5L3 0Z`;
  let out = `<path class="bf" d="${side}"/>`;
  out += `<path class="kf" d="${top}"/>`;
  out += P(hl(3, 0.5, 3, 10, { ov: 0.2 }), 'k');
  // tahini : volutes crème
  out += P('M-10 -6.2C-6 -9.8 -3 -3.6 1 -7.6S7 -9.6 10 -7', 'wl');
  out += P('M-5.6 -3.4C-2.4 -5.6 0.6 -1.6 4 -4.2', 'wl', 'opacity=".8"');
  // craquelures du flanc
  out += P('M-11 2.4l2.4 1.2M-5 5.2l2 .6M8 3.2l2.2-1.4', 'wl', 'opacity=".55"');
  return out;
}

export function scone(pal) {
  seed(430);
  const dough = mix(pal.tint, pal.taupe, 0.22);
  const shape = curly(
    [
      [-15, 9],
      [-12.5, -1],
      [-8, -9],
      [-2, -13],
      [5, -12],
      [11, -6],
      [15, 2],
      [14, 9],
    ],
    0.22,
    false,
  );
  let out = `<path class="kp" style="fill:${dough}" d="${shape}Q0 12.6 -15 9Z"/>`;
  out += P(smooth([[-13, 3], [-4, 4.8], [6, 3.6], [14.6, 4.2]], false, 0.3), 's');
  for (const [x, y] of [[-6, -4], [2, -7], [6, -1], [-1, 0], [9, 7], [-8, 7]]) {
    out += `<path class="bf" d="${hellipse(x, y, 1.3, 1, 0.2, 5)}"/>`;
  }
  return out;
}

/* ---------- Tasses ---------- */

/** Tasse à espresso + soucoupe. Origine : centre de la soucoupe. Calques nommés. */
export function espressoCup(o = {}) {
  seed(500);
  const saucer = `<g class="cup-shadow">${P(hellipse(0, 1.5, 25, 5.6, 0.3, 10), 'kt')}${P(hellipse(0, 0, 16, 3.2, 0.2, 8), 's')}</g>`;
  const handle = `<g class="cup-handle">${P('M12.6 -16.2C21 -19 22.4 -9.4 13 -7.6', 'k')}${P('M12.8 -13.6C17.4 -14.8 17.6 -10.6 13.2 -10', 's')}</g>`;
  const body = `<g class="cup-body">${P('M-14 -21.4C-14 -8 -11 -1.2 0 -1C11 -1.2 14 -8 14 -21.4Z', 'kp')}${P('M-9.6 -9C-8 -5.4 -5 -4 -2.2 -3.8', 's')}</g>`;
  const liquid = `<g class="cup-liquid">${P(hellipse(0, -21.4, 14, 3.4, 0.15, 10), 'kp')}<path class="bf" d="${hellipse(0, -20.9, 11.6, 2.4, 0.1, 10)}"/>${P(hellipse(-1.2, -21.2, 6, 1, 0.1, 6), 'wl', 'opacity=".55"')}</g>`;
  return saucer + handle + body + liquid;
}

/** Vapeur (trois volutes, animables). Origine : base de la vapeur. */
export function steam(h = 26) {
  seed(510);
  const v = (x, s) =>
    smooth(
      [
        [x, 0],
        [x - 3 * s, -h * 0.25],
        [x + 2.6 * s, -h * 0.52],
        [x - 2.2 * s, -h * 0.78],
        [x + 1, -h],
      ],
      false,
      0.2,
    );
  return `<g class="steam">${P(v(-5, 1), 'k', 'data-steam="0"')}${P(v(1, -0.8), 'k', 'data-steam="1"')}${P(v(6, 0.9), 'k', 'data-steam="2"')}</g>`;
}

/** Cappuccino vu de trois quarts, mousse avec latte art. art : 'rosetta' | 'heart' | 'dog'. */
export function cappuccino(art = 'rosetta', pal) {
  seed(520);
  const foam = mix(pal.cream, pal.tint, 0.35);
  const brew = mix(pal.taupe, pal.tint, 0.25);
  let out = '';
  out += P(hellipse(0, 2, 36, 7.4, 0.3, 12), 'kt'); // soucoupe
  out += P(hellipse(0, 0.6, 22, 4, 0.2, 10), 's');
  out += P('M24.2 -26C35.6 -30 37.6 -13 24 -11.4', 'k');
  out += P('M24.2 -21.6C30.6 -23.4 31 -16.6 24.4 -15.8', 's');
  out += P('M-26 -33C-26 -12 -17 -2 0 -1.6C17 -2 26 -12 26 -33Z', 'kp');
  out += P('M-19 -16C-16 -9 -11 -6.4 -6 -5.6', 's');
  out += `<path class="k" style="fill:${brew}" d="${hellipse(0, -33, 26, 6.6, 0.15, 12)}"/>`;
  out += `<path style="fill:${foam}" d="${hellipse(0, -32.8, 22.6, 5.2, 0.15, 12)}"/>`;
  // latte art aplati en perspective (scale Y)
  let a = '';
  if (art === 'dog') {
    a += `<path style="fill:${brew}" d="${curly(ellipsePts(0, 0, 9, 8, 10, 0.4), 0.3)}"/>`;
    a += `<path style="fill:${brew}" d="${smooth([[-8, -5], [-14, -2], [-14, 6], [-9, 7]], true)}"/>`;
    a += `<path style="fill:${brew}" d="${smooth([[8, -5], [14, -2], [14, 6], [9, 7]], true)}"/>`;
    a += `<path style="fill:${foam}" d="${hellipse(-3.4, -1, 1.2, 1.6, 0, 6)}M4.6 -1a1.2 1.6 0 1 0 .01 0Z"/>`;
    a += `<path style="fill:${foam}" d="${hellipse(0, 3, 2.2, 1.4, 0, 6)}"/>`;
  } else if (art === 'heart') {
    a += `<path style="fill:${brew}" d="M0 8C-12 0 -12 -9 -5 -9C-2 -9 0 -6 0 -4C0 -6 2 -9 5 -9C12 -9 12 0 0 8Z"/>`;
    a += `<path style="fill:${foam}" d="M0 4C-6 -1 -6 -5 -3 -5C-1.5 -5 0 -3 0 -2C0 -3 1.5 -5 3 -5C6 -5 6 -1 0 4Z"/>`;
  } else {
    // rosetta : feuilles empilées + tige
    const leaves = [
      [-12, 9],
      [-8.5, 8],
      [-5, 7],
      [-1.5, 6],
      [2, 5],
      [5.5, 4],
      [8.6, 2.8],
    ];
    leaves.forEach(([x, w], i) => {
      a += `<path style="fill:${i % 2 ? foam : brew}" d="M${x} 0C${x + 2.4} ${-w} ${x + 5} ${-w} ${x + 5.6} 0C${x + 5} ${w} ${x + 2.4} ${w} ${x} 0Z"/>`;
    });
    a += `<path style="fill:${brew}" d="M-15 0C-12 -9 -9 -10 -6 -10C-11 -6 -12 -3 -12 0C-12 3 -11 6 -6 10C-9 10 -12 9 -15 0Z"/>`;
    a += `<path style="fill:none;stroke:${brew};stroke-width:1.3;stroke-linecap:round" d="M-15 0H14"/>`;
  }
  out += `<g class="latte" transform="translate(0 -32.8) scale(1 .4)">${a}</g>`;
  return out;
}

/* ---------- Étoiles, fleurs, feuilles ---------- */

export function star(r = 10, cls = 'kc') {
  return P(sparkle(0, 0, r, 0.17), cls);
}

export function flower(r = 7, cls = 'kc') {
  seed(610);
  let out = '';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    const cx = Math.cos(a) * r * 0.62;
    const cy = Math.sin(a) * r * 0.62;
    out += P(hellipse(cx, cy, r * 0.42, r * 0.42, 0.15, 6), cls);
  }
  out += P(circle(0, 0, r * 0.3), 'ka');
  return out;
}

export function leaf(l = 14, cls = 'kc') {
  return P(`M0 0C${f(l * 0.3)} ${f(-l * 0.36)} ${f(l * 0.78)} ${f(-l * 0.3)} ${l} 0C${f(l * 0.7)} ${f(l * 0.32)} ${f(l * 0.3)} ${f(l * 0.3)} 0 0Z`, cls) + P(`M1 0Q${f(l * 0.5)} ${f(-l * 0.04)} ${f(l * 0.86)} 0`, 's');
}

/** Petit bouquet en pot (vitrine). Base (0,0). */
export function bouquet() {
  seed(640);
  let out = P('M-7 0L-8.4 -10H8.4L7 0Z', 'ka');
  out += P(hl(-9, -10, 9, -10, { ov: 0.3 }), 'k');
  const heads = [
    [-6, -17, 3.6],
    [0, -21, 4],
    [6, -17.5, 3.4],
    [-2.6, -14, 3],
    [3.8, -13.6, 3],
  ];
  for (const [x, y, r] of heads) out += P(curly(ellipsePts(x, y, r, r, 6, 0.2), 0.36), 'kp');
  return out;
}

/** Hachures « coffee grounds » réutilisables (miettes pour particules). */
export function crumb(r = 2) {
  seed(650 + Math.floor(r * 10));
  return `<path class="bf" d="${smooth(ellipsePts(0, 0, r, r * 0.75, 5, r * 0.25), true)}"/>`;
}

export { G };
