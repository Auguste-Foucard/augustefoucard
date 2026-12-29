/**
 * Emblèmes de classement : taillés à facettes, sans nom ni lettre. L'apparence change à chaque palier de `TIERS` (progress.ts).
 * 0 pierre brute · 1 acier · 2 émeraude · 3 améthyste · 4 rubis incandescent · 5 obsidienne · 6 obsidienne et or · 7 couronne ténébreuse.
 * Les éléments animés portent une classe (e-…) ; le style ne les anime que là où l'emblème est mis en avant.
 */
type P = [number, number];
const pts = (l: P[]) => 'M' + l.map((p) => p.join(' ')).join('L') + 'z', f = (l: P[], c: string, o = '') => `<path d="${pts(l)}" fill="${c}"${o}/>`, flip = (l: P[]): P[] => l.map(([x, y]) => [120 - x, y]);
/** Même facette des deux côtés : la gauche prend la lumière, la droite l'ombre. */
const both = (l: P[], a: string, b: string, o = '') => f(l, a, o) + f(flip(l), b, o);
const O: P[] = [[60, 6], [105, 31], [102, 85], [60, 113], [18, 85], [15, 31]], I: P[] = [[60, 20], [92, 38], [90, 77], [60, 97], [30, 77], [28, 38]];
/** Anneau en biseau : [haut gauche, haut droite, droite, bas droite, bas gauche, gauche] */
const ring = (c: string[]) => [5, 0, 1, 2, 3, 4].map((k, n) => { const m = (k + 1) % 6; return f([O[k], O[m], I[m], I[k]], c[n]); }).join('');
const heart = (deep: string, mid: string, lit: string) => f(I, deep) + both([[60, 20], [28, 38], [42, 45], [60, 34]], lit, mid) + both([[28, 38], [42, 45], [36, 70], [30, 77]], mid, deep) + both([[60, 97], [30, 77], [36, 70], [60, 84]], mid, deep) + f([[60, 20], [92, 38], [90, 77], [60, 97]], '#000', ' opacity=".16"');
const ball = (tint: string) => `<circle cx="60" cy="56" r="14.500" fill="#000" opacity=".35"/><circle cx="60" cy="54.500" r="13.500" fill="url(#eB)"/><g fill="${tint}" opacity=".38"><circle cx="54" cy="50" r="1.700"/><circle cx="60" cy="47.500" r="1.700"/><circle cx="66" cy="50" r="1.700"/><circle cx="57" cy="55" r="1.800"/><circle cx="63.500" cy="55" r="1.800"/><circle cx="69.500" cy="55.500" r="1.600"/><circle cx="51" cy="56" r="1.600"/><circle cx="54.500" cy="61" r="1.700"/><circle cx="60.500" cy="61.500" r="1.800"/><circle cx="66.500" cy="61" r="1.600"/></g>`;
const vee = (a: string, b: string) => f([[37, 65], [60, 77], [60, 85]], a) + f([[83, 65], [60, 77], [60, 85]], b);
const star = (x: number, y: number, r: number, c: string, d: number) => `<path class="e-sp" style="animation-delay:${d}s" d="M${x} ${y - r}L${x + r * 0.42} ${y}L${x} ${y + r}L${x - r * 0.42} ${y}z" fill="${c}"/>`;
const sparks = (c: string, l: [number, number, number][]) => l.map(([x, y, r], i) => star(x, y, r, c, -i * 0.53)).join('');
const gem = (x: number, y: number, w: number, h: number, a: string, b: string, c: string) => f([[x, y - h], [x - w, y], [x, y]], a) + f([[x, y - h], [x + w, y], [x, y]], b) + f([[x - w, y], [x, y + h], [x, y]], b) + f([[x + w, y], [x, y + h], [x, y]], c);
const glow = (g: string, r = 74) => `<circle class="e-gl" cx="60" cy="60" r="${r}" fill="url(#${g})"/>`;
/** Anneau d'énergie en orbite, à partir de l'obsidienne. */
const orbit = (a: string, b: string, d: string, r: number) => `<g class="e-au"><circle cx="60" cy="61" r="${r}" fill="none" stroke="${a}" stroke-width="4" opacity=".35"/><circle cx="60" cy="61" r="${r}" fill="none" stroke="${b}" stroke-width="1.600" stroke-linecap="round" stroke-dasharray="${d}"/></g>`;
const shine = '<g clip-path="url(#eC)"><path class="e-sh" d="M-34 122L-8-4h14l-26 126z" fill="#fff" opacity=".5"/></g>';
const line = `<path d="${pts(O)}" fill="none" stroke="#071233" stroke-width="3.500" stroke-linejoin="round" opacity=".55"/>`, rim = (c: string) => `<path d="${pts(I)}" fill="none" stroke="${c}" stroke-width="1.200" stroke-linejoin="round" opacity=".8"/>`;

const T: (() => string)[] = [
  // Pierre brute : mate, ébréchée, sans éclat
  () => line + ring(['#a8a196', '#948d82', '#6e685f', '#5c574f', '#6a645b', '#8a8378']) + f(I, '#57524a') + f([[60, 20], [28, 38], [30, 77], [60, 97]], '#645e55') + `<path d="M17 52l8 4 1 9 6 4M101 74l-8-2-3 7M78 14l-3 7 5 5-1 6" fill="none" stroke="#4a453e" stroke-width="1.500"/>` + ball('#8b8b8b') + vee('#c9c2b5', '#a59d90'),
  // Acier
  () => line + ring(['#d5dcea', '#aab4c9', '#7c879f', '#6a748c', '#8590a8', '#b5bfd2']) + heart('#29313f', '#364052', '#4a566b') + rim('#171c27') + shine + ball('#93a0b8') + vee('#ffffff', '#c3ccdd'),
  // Émeraude
  () => glow('eG2', 66) + line + ring(['#8dffd9', '#2fe0ab', '#0c9a74', '#0a7d62', '#14b085', '#3fecba']) + heart('#04382f', '#0a5647', '#15806a') + rim('#02251f') + shine + ball('#7fbcae') + vee('#e6fff7', '#8ff0d2') + sparks('#c9fff0', [[8, 20, 3.500], [113, 84, 3]]),
  // Améthyste
  () => glow('eG3', 70) + line + ring(['#e6b8ff', '#b867f5', '#7c2bc9', '#6419ab', '#9440e0', '#cf8bff']) + heart('#260848', '#3d1170', '#6a27ad') + rim('#17042f') + both([[36, 46], [32.500, 56], [36, 66]], '#e9c2ff', '#8b3ad6') + both([[36, 46], [39.500, 56], [36, 66]], '#a65aec', '#d59cff') + shine + ball('#a690c9') + vee('#fbeaff', '#cf9bff') + sparks('#f0d2ff', [[6, 18, 4], [114, 22, 3], [110, 98, 3.500]]),
  // Rubis incandescent
  () => glow('eG4') + line + ring(['#ffb0a3', '#ff5a5a', '#c3122f', '#a30b2a', '#dd2540', '#ff7a70']) + heart('#3d0312', '#65071f', '#a80f30') + `<path class="e-em" d="${pts([[60, 97], [30, 77], [36, 62], [60, 80], [84, 62], [90, 77]])}" fill="url(#eF)"/>` + rim('#2a020c') + both([[33, 44], [40, 50], [40, 66], [34, 74]], '#ffb066', '#ff7a3d') + shine + ball('#c99a90') + vee('#ffe9b0', '#ff9d4a') + sparks('#ffb35c', [[8, 20, 4], [18, 8, 2.600], [108, 14, 4], [116, 50, 4], [2, 58, 3.500], [100, 102, 3]]),
  // Obsidienne et énergie violette
  () => glow('eG5', 78) + orbit('#8f37dd', '#d9a6ff', '26 74 12 90', 57) + both([[14, 36], [-7, 26], [-3, 50], [13, 72]], '#c77bff', '#8f3fe6') + both([[14, 36], [13, 72], [7, 44]], '#7a2bcf', '#5a1aa6') + both([[16, 76], [3, 66], [6, 80], [18, 90]], '#4a3a78', '#33265c') + line + ring(['#66608c', '#4a456c', '#221e38', '#8f37dd', '#b45cff', '#393453']) + heart('#0a0813', '#17122a', '#2e2750') + `<path class="e-em" d="${pts([[60, 97], [30, 77], [36, 66], [60, 82], [84, 66], [90, 77]])}" fill="url(#eV)"/>` + rim('#b56cff') + shine + ball('#a290c8') + vee('#f6dcff', '#b765ff') + sparks('#c98bff', [[2, 12, 3.500], [16, 3, 2.600], [106, 8, 4], [122, 78, 4], [-4, 84, 3.500], [114, 102, 3]]),
  // Obsidienne cerclée d'or
  () => glow('eG6', 80) + orbit('#c98a22', '#fff0b8', '48 40 20 60 12 30', 58) + both([[15, 42], [-11, 22], [-6, 46], [13, 58]], '#ffe39a', '#e5a93a') + both([[15, 42], [13, 58], [2, 40]], '#c98a22', '#a86c12') + both([[14, 64], [-2, 54], [2, 70], [16, 80]], '#ffd36b', '#d0912a') + line + ring(['#fff0b8', '#ffd467', '#c98a22', '#a4690f', '#d79a30', '#ffe08a']) + heart('#08070f', '#15121f', '#2b2740') + rim('#ffcf5e') + f([[60, 84], [50, 104], [60, 122]], '#ffe7a0') + f([[60, 84], [70, 104], [60, 122]], '#c4831c') + shine + ball('#a9a2bb') + vee('#fff2c0', '#f0b23c') + sparks('#ffd873', [[6, 10, 4.500], [-4, 20, 2.600], [112, 8, 4.500], [126, 84, 4], [-8, 82, 4], [104, 110, 3]]),
  // Couronne ténébreuse : or, ombre et anneau d'énergie
  () => {
    const A: P[] = [[60, 26], [88, 34], [95, 41], [90, 82], [73, 93], [60, 108], [47, 93], [30, 82], [25, 41], [32, 34]];
    return glow('eG7', 84) + `<g class="e-au"><circle cx="60" cy="61" r="56" fill="none" stroke="#7c2bf0" stroke-width="5" opacity=".45"/><circle cx="60" cy="61" r="56" fill="none" stroke="#d9a6ff" stroke-width="1.800" stroke-dasharray="70 14 34 8 90 18 60 12"/></g>`
      + both([[20, 50], [-14, 22], [-7, 44], [18, 72]], '#fff0b6', '#e3a636') + both([[20, 50], [18, 72], [2, 42]], '#c8871f', '#a2660e') + both([[18, 68], [-7, 54], [-1, 69], [20, 82]], '#a552f5', '#7426c9') + both([[20, 80], [4, 73], [9, 84], [24, 90]], '#7b2fd2', '#5a1ba5')
      + `<path d="${pts(A)}" fill="#0a0616"/>` + both([[60, 26], [32, 34], [25, 41], [42, 50], [60, 42]], '#6e2bc0', '#3f1580') + both([[25, 41], [42, 50], [37, 74], [30, 82]], '#1e1040', '#130a2b') + both([[30, 82], [37, 74], [60, 90], [60, 108], [47, 93]], '#2d1463', '#1b0c42')
      + both([[54, 24], [30, 28], [16, 38], [21, 66], [25, 88], [44, 97], [60, 118], [60, 106], [49, 91], [33, 82], [28, 42], [36, 36], [52, 33]], '#ffdf8a', '#d2922a') + both([[54, 24], [30, 28], [16, 38], [19, 40], [31, 31], [53, 28]], '#fff6d2', '#ffd772') + both([[25, 88], [44, 97], [60, 118], [60, 112], [46, 94], [27, 85]], '#b8761a', '#8f560c')
      + f([[60, 0], [51, 21], [60, 42]], '#fff3c4') + f([[60, 0], [69, 21], [60, 42]], '#d3932b') + shine + ball('#a78fd0') + vee('#f8e2ff', '#b15cff') + `<g class="e-em">${gem(60, 97, 5, 10, '#f3d3ff', '#b45cff', '#6d1fc0')}</g>` + sparks('#cf95ff', [[6, 12, 4], [14, 2, 2.600], [112, 10, 4.500], [126, 60, 3], [-10, 70, 4], [128, 82, 4], [4, 104, 3.500], [114, 106, 3]]);
  },
];
export const emblem = (tier: number, c = '') => `<svg class="emb t${tier} ${c}" viewBox="-14 -4 148 130" aria-hidden="true">${T[Math.max(0, Math.min(T.length - 1, tier))]()}</svg>`;
const rad = (id: string, c: string, o: number) => `<radialGradient id="${id}"><stop offset=".35" stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`, up = (id: string, a: string, b: string) => `<linearGradient id="${id}" x1="0" y1="1" x2="0" y2="0"><stop stop-color="${a}" stop-opacity=".95"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></linearGradient>`;
export const EMBLEM_DEFS = `<radialGradient id="eB" cx=".36" cy=".28" r=".85"><stop stop-color="#fff"/><stop offset=".55" stop-color="#eef0fa"/><stop offset="1" stop-color="#9aa0c0"/></radialGradient>${rad('eG2', '#2fe0ab', 0.4)}${rad('eG3', '#b061ff', 0.55)}${rad('eG4', '#ff4a35', 0.75)}${rad('eG5', '#8a35f0', 0.8)}${rad('eG6', '#ffb52e', 0.7)}${rad('eG7', '#5a12d0', 0.95)}${up('eF', '#ff8a2a', '#ff2a3a')}${up('eV', '#c060ff', '#6a1fd0')}<clipPath id="eC"><path d="${pts(O)}"/></clipPath>`;
