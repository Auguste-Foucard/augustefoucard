/* --------------------------------------------------------------------------
   Personnages : Noisette (mascotte originale du prototype), le barista,
   quelques clients, un pigeon de Montmartre.
   Chaque personnage animé est découpé en calques nommés (data-part) pour
   permettre de vraies animations (rotation des oreilles, queue, paupières…).
   -------------------------------------------------------------------------- */
import { seed, jit, f, hl, smooth, curly, ellipsePts, hellipse, circle, P, G } from './kit.js';

/* ============================== NOISETTE ============================== */
/* Repère 0 0 120 140, chien assis de face, pattes au sol en y=134.        */

export const DOG_VB = '0 0 120 140';
export const DOG_PIVOTS = {
  root: [60, 134],
  tail: [84, 118],
  body: [60, 134],
  head: [60, 70],
  earL: [37, 33],
  earR: [83, 33],
  face: [60, 50],
};

function earPts(mirror) {
  const pts = [
    [41, 30],
    [44, 40],
    [44.2, 52],
    [41, 62],
    [35.4, 69.6],
    [28, 68.4],
    [23.6, 58.6],
    [23.4, 46],
    [27, 35.6],
    [33.6, 30],
  ];
  return mirror ? pts.map(([x, y]) => [120 - x, y]) : pts;
}

export function dog(id = 'dog') {
  seed(901);
  // queue pompon
  const tail = G(P('M84 119C92.4 115.6 96.6 107.4 97.6 99', 'k') + P(curly(ellipsePts(99, 92.6, 7.6, 7.2, 8, 0.4), 0.42), 'kp'), `data-part="tail"`);

  seed(902);
  const bodyPts = [
    [43, 64],
    [77, 64],
    [82.4, 80],
    [86.4, 97],
    [88.6, 114],
    [85.6, 131],
    [34.4, 131],
    [31.4, 114],
    [33.6, 97],
    [37.6, 80],
  ];
  const bodyShape = curly(bodyPts, 0.36);
  const backPaws =
    P(hellipse(29.6, 131.4, 8.6, 4, 0.2, 8), 'kp') +
    P('M26 130.4v2.4M30 130v2.6', 's') +
    P(hellipse(90.4, 131.4, 8.6, 4, 0.2, 8), 'kp') +
    P('M90 130v2.6M94 130.4v2.4', 's');
  const chest = P(curly([[51, 86], [55, 92.4], [60, 95.6], [65, 92.4], [69, 86]], 0.42, false, true), 's');
  const collar = P('M43.4 69.4Q60 78.6 76.6 69.4L75.8 75Q60 84 44.2 75Z', 'ka') + P('M60 80.2V81.6', 'k') + P(circle(60, 86, 4.8), 'kd');
  const body = G(P(bodyShape, 'kp') + chest + collar, `data-part="body"`);

  const leg = (x) =>
    `<path class="fp" d="M${x} 98L${x - 0.4} 128.6Q${x - 0.4} 133.6 ${x + 4.8} 133.6Q${x + 10} 133.6 ${x + 9.8} 128.6L${x + 9.4} 98Z"/>` +
    P(`M${x} 99L${x - 0.4} 128.6Q${x - 0.4} 133.6 ${x + 4.8} 133.6Q${x + 10} 133.6 ${x + 9.8} 128.6L${x + 9.4} 99`, 'k') +
    P(`M${x + 3.2} 131v2.4M${x + 6.4} 131v2.4`, 's');
  const legs = G(backPaws + leg(47.6) + leg(62.8), `data-part="legs"`);

  seed(903);
  const headShape = curly(
    [
      [60, 22],
      [70.6, 23.4],
      [79, 29],
      [84, 38.6],
      [84.6, 49],
      [81, 59.4],
      [72.4, 67.4],
      [60, 70.4],
      [47.6, 67.4],
      [39, 59.4],
      [35.4, 49],
      [36, 38.6],
      [41, 29],
      [49.4, 23.4],
    ],
    0.34,
  );
  const tuft = P(curly([[50, 26], [55, 18.6], [62, 17], [69, 20], [72, 27]], 0.4, false, false), 'kp');
  const eyesOpen = `<g class="eo">${P(hellipse(50.6, 47, 2.5, 3, 0.05, 8), 'fi')}${P(hellipse(69.4, 47, 2.5, 3, 0.05, 8), 'fi')}<circle class="fc" cx="51.5" cy="45.8" r=".85"/><circle class="fc" cx="70.3" cy="45.8" r=".85"/></g>`;
  const eyesHappy = `<g class="eh" style="display:none">${P('M47 48.6Q50.6 43.6 54.2 48.6', 'k')}${P('M65.8 48.6Q69.4 43.6 73 48.6', 'k')}</g>`;
  const eyesClosed = `<g class="ec" style="display:none">${P('M47.2 47Q50.6 50.2 54 47', 'k')}${P('M66 47Q69.4 50.2 72.8 47', 'k')}</g>`;
  const brows = `<g class="eb" style="display:none">${P('M47.4 41.4Q50.4 39.6 53.4 40.8', 's')}${P('M66.6 40.8Q69.6 39.6 72.6 41.4', 's')}</g>`;
  const eyes = G(eyesOpen + eyesHappy + eyesClosed, `data-part="eyes"`);
  const blush = `<g class="blush" opacity=".22"><circle class="fa" cx="44.6" cy="55" r="3.4"/><circle class="fa" cx="75.4" cy="55" r="3.4"/></g>`;
  const nose = P('M54.6 52.6Q60 50.4 65.4 52.6Q64.6 57.4 60 58.4Q55.4 57.4 54.6 52.6Z', 'kd');
  const mouth = P('M60 58.4V60.6M55.4 60.2Q57.8 63.4 60 60.6Q62.2 63.4 64.6 60.2', 'k');
  const tongue = `<g class="tongue" style="display:none">${P('M57.8 61.8Q57.6 67.4 60 67.4Q62.4 67.4 62.2 61.8', 'ka')}${P('M60 62.6V65.2', 's')}</g>`;
  const mouthO = `<g class="mo" style="display:none">${P(hellipse(60, 63.2, 2.2, 2.6, 0.1, 6), 'kf')}</g>`;
  const face = G(brows + eyes + blush + tongue + mouthO + nose + mouth, `data-part="face"`);

  seed(904);
  const earL = G(P(curly(earPts(false), 0.36), 'kp') + P('M35 42Q31.6 50 33.4 60', 's'), `data-part="earL"`);
  seed(905);
  const earR = G(P(curly(earPts(true), 0.36), 'kp') + P('M85 42Q88.4 50 86.6 60', 's'), `data-part="earR"`);

  const head = G(tuft + P(headShape, 'kp') + face + earL + earR, `data-part="head"`);
  return `<g data-part="root" id="${id}">${tail}${body}${legs}${head}</g>`;
}

/** Variante statique simplifiée (icône) : tête seule. */
export function dogHead() {
  return dog('dh');
}

/* ============================== BARISTA ============================== */
/* Repère 0 0 80 92, coupé en bas par le comptoir (y=92).                 */

export const BARISTA_VB = '0 0 80 92';
export function barista() {
  seed(950);
  const torso = P('M8 92Q9.6 60 24 54.6Q40 50 56 54.6Q70.4 60 72 92Z', 'kp');
  let stripes = '';
  [[64, 13, 67], [71, 11, 69.4], [78, 9.8, 70.4], [85, 9, 71.2]].forEach(([y, a, b]) => (stripes += P(hl(a, y, b, y, { ov: 0.2, bow: 0.3 }), 's')));
  const apron = P('M24.6 62L55.4 62L58 92L22 92Z', 'ko') + P('M26 62.4L28.6 54.4M54 62.4L51.4 54.4', 'k') + P(hl(31, 76, 49, 76, { ov: 0.2 }), 'wl');
  const neck = P('M35 47V53.4M45 47V53.4', 'k');
  const head = P(hellipse(40, 36.6, 12.2, 13, 0.25, 10), 'kp');
  const beanie = P('M27.4 34.2Q26 17.6 40 17Q54 17.6 52.6 34.2Q40 30.4 27.4 34.2Z', 'ko') + P('M28 29.6Q40 26 52 29.6', 'wl') + P(hellipse(40, 15.6, 3, 2.6, 0.1, 6), 'ko');
  const glasses = P(circle(35.4, 39, 3.4), 'k') + P(circle(44.6, 39, 3.4), 'k') + P('M38.8 38.6Q40 37.8 41.2 38.6', 's');
  const eyes = `<g data-part="beyes"><circle class="fi" cx="35.6" cy="39.2" r="1.05"/><circle class="fi" cx="44.6" cy="39.2" r="1.05"/></g>`;
  const smile = P('M37 44.6Q40 47 43 44.6', 'k');
  const mustache = '';
  const arm = G(
    P('M60 58C67 62 70 70 66 80', 'k') +
      P('M66 80Q62 82.6 58 80', 'k') +
      // pichet à lait
      G(P('M54 66L66 66L64.6 80L55.4 80Z', 'kc') + P('M54 66L51 63.4', 'k') + P('M66 69Q70.6 70 69 75.4L65 76', 's'), 'data-part="pitcher"'),
    'data-part="arm"',
  );
  return torso + stripes + apron + neck + head + beanie + glasses + eyes + smile + mustache + arm;
}

/* ============================== CLIENTS ============================== */

/** Client lisant le journal (silhouette discrète). Repère 0 0 44 52. */
export function clientReader() {
  seed(960);
  return (
    P(hellipse(19, 13, 6.4, 7, 0.2, 8), 'kp') +
    P(curly([[13, 9], [16, 4.6], [21, 4], [25, 8]], 0.4, false, false), 'k') +
    P('M7 52Q8 28 19 25Q30 28 31 52', 'kp') +
    G(P('M22 22L40 20L42 44L24 46Z', 'kc') + P('M26 27L37 26M26 31L38 30M26 35L36 34', 's'), 'data-part="paper"')
  );
}

/** Cliente qui boit son café (bras animable). Repère 0 0 44 52. */
export function clientSipper() {
  seed(970);
  return (
    P('M10 52Q11 29 22 26Q33 29 34 52', 'kp') +
    P(hellipse(22, 14, 6.6, 7.2, 0.2, 8), 'kp') +
    P(curly([[15.6, 12], [16, 6], [22, 4.4], [28, 6.6], [29, 12]], 0.36, false, false), 'kt') +
    P(hellipse(28.6, 7.6, 2.6, 2.4, 0.1, 6), 'kt') +
    G(P('M30 34Q38 34 37 26', 'k') + P('M33.6 21.6H40L39.4 26.6H34.2Z', 'kc'), 'data-part="sip"')
  );
}

/* ============================== PIGEON ============================== */
/* Repère 0 0 44 34, pattes au sol en y=33.                                */
export function pigeon() {
  seed(980);
  const body = P(smooth([[6, 15], [14, 10.6], [26, 12], [32, 18], [28, 25], [16, 27], [6, 22]], true, 0.2), 'kt');
  const wing = P('M11 16.4C16 12.6 24 13.4 28 18.6C22 21.4 16 22 11 20.4Z', 'ko') + P('M14 19.6L20 20M17 17.4L23 18', 'wl');
  const tail = P('M7 17L0.6 13.6L1.4 20.4Z', 'kt');
  const head = G(P(hellipse(33, 10, 5, 4.8, 0.1, 8), 'kp') + P('M37.6 9.6L41.6 11L37.6 12', 'ka') + '<circle class="fi" cx="34.4" cy="8.8" r=".9"/>' + P('M29.4 13.6Q31.6 15 33.6 14.4', 'al'), 'data-part="phead"');
  const legA = G(P('M18 26.6L17 33L19.6 33', 'k'), 'data-part="legA"');
  const legB = G(P('M23 26.4L23.4 33L26 33', 'k'), 'data-part="legB"');
  return legA + legB + tail + body + wing + head;
}
