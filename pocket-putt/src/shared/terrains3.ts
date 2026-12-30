import type { Bar, Course, Force, Ground, Shape, V } from './course.ts';

/**
 * Quatrième série : les courants. Peu d'obstacles, une seule idée par terrain, et du gazon fléché qui dévie la balle.
 * Tous sont réalisables avec la balle de départ, Force 60 et Précision 30 (vérifié par test/terrains.test.ts).
 */
const box = (x: number, y: number, X: number, Y: number): V[] => [[x, y], [X, y], [X, Y], [x, Y]];
const cut = (x: number, y: number, X: number, Y: number, k: number): V[] => [[x + k, y], [X - k, y], [X, y + k], [X, Y - k], [X - k, Y], [x + k, Y], [x, Y - k], [x, y + k]];
const mur = (a: V, b: V, r = 8, m?: Bar['m']): Bar => ({ a, b, r, ...(m ? { m } : {}) });
const D = Math.SQRT1_2, UP: V = [0, -1], DOWN: V = [0, 1], LEFT: V = [-1, 0], RIGHT: V = [1, 0], NE: V = [D, -D], NW: V = [-D, -D], SW: V = [-D, D];
/** Courant : une zone, un sens, une force (170 : net ; 240 : fort). */
const cour = (z: V[] | [number, number, number, number], dir: V, f = 190): Force => ({ k: 'slope', dir, f, ...(Array.isArray(z[0]) ? { poly: z as V[] } : { rect: z as [number, number, number, number] }) });
/** Bande à 45° montant vers la droite : elle coupe le bord gauche (x = 24) entre y et y + w. */
const biais = (y: number, w: number, x0 = 24, x1 = 336): V[] => [[x0, y], [x1, y - (x1 - x0)], [x1, y - (x1 - x0) + w], [x0, y + w]];
const eau = (g: Shape): Ground => ({ ...g, s: 'water' });
const pont = (x: number, y: number, w: number, h: number): Ground => ({ s: 'grass', rect: [x, y, w, h], look: 'planks' });
const roc = 'stone' as const, mer: Ground = { s: 'water', rect: [0, 0, 360, 600] };

const LOT: Course[] = [
  // --- courants opposés
  { // de grandes bandes en biais, montantes et descendantes, un étang au milieu, un trou de chaque côté
    id: 'tresse', name: 'La Tresse', theme: 'jardin', diff: 3, limit: 85, tip: 'Les bandes montent et descendent tour à tour. Deux trous : choisis celui que le courant t’offre.',
    outline: box(24, 24, 336, 576), tee: [214, 500, 112, 62], start: [270, 532], hole: [54, 150], hole2: [306, 262],
    forces: [cour(biais(300, 34), DOWN), cour(biais(392, 34), UP), cour(biais(500, 34), DOWN), cour(biais(592, 34), UP)],
    grounds: [eau({ poly: cut(146, 226, 200, 300, 16) })],
  },
  { // quatre tapis d'herbe, un sens sur deux
    id: 'contresens', name: 'Contresens', theme: 'plage', diff: 2, limit: 75, tip: 'À droite, à gauche, à droite, à gauche. Un tir vif traverse presque droit, un tir mou se fait promener.',
    outline: box(24, 24, 336, 576), tee: [60, 494, 240, 62], start: [180, 526], hole: [180, 82],
    forces: [cour([24, 396, 312, 58], RIGHT), cour([24, 324, 312, 58], LEFT), cour([24, 252, 312, 58], RIGHT), cour([24, 180, 312, 58], LEFT)],
  },
  { // une voie qui monte, une voie qui descend
    id: 'escalator', name: 'L’Escalator', theme: 'usine', diff: 2, limit: 75, tip: 'À gauche, ça monte tout seul. À droite, ça redescend. Le trou est en haut à droite.',
    outline: cut(24, 24, 336, 576, 30), tee: [70, 500, 220, 58], start: [180, 530], hole: [272, 84],
    forces: [cour([40, 170, 124, 270], UP, 210), cour([196, 170, 124, 270], DOWN, 200)], bars: [mur([180, 180], [180, 430], 6)],
  },
  { // deux courants qui se croisent, un carré calme au centre
    id: 'carrefour', name: 'Le Carrefour', theme: 'chateau', diff: 3, limit: 80, edge: roc, tip: 'Le carré du milieu est calme. Partout ailleurs, l’herbe décide avec toi.',
    outline: box(24, 24, 336, 576), tee: [36, 500, 150, 60], start: [110, 532], hole: [284, 80],
    forces: [cour([24, 260, 108, 96], RIGHT), cour([228, 260, 108, 96], LEFT), cour([132, 150, 96, 110], DOWN, 180), cour([132, 356, 96, 110], UP, 200)],
  },
  // --- grandes diagonales
  { // un seul immense courant en diagonale
    id: 'grandbiais', name: 'Le Grand Biais', theme: 'desert', diff: 2, limit: 75, tip: 'Tout le milieu file vers le bas à gauche. Vise plus à droite que tu ne le crois.',
    outline: box(24, 24, 336, 576), tee: [120, 496, 200, 62], start: [220, 528], hole: [250, 84],
    forces: [cour([[24, 210], [336, 150], [336, 380], [24, 440]], SW, 170)],
  },
  { // deux diagonales opposées qui dessinent un éclair jusqu'au trou
    id: 'eclair', name: 'L’Éclair', theme: 'montagne', diff: 3, limit: 80, tip: 'Laisse le premier courant t’emmener à droite, le second te ramène vers le trou.',
    outline: box(24, 24, 336, 576), tee: [36, 496, 130, 62], start: [90, 528], hole: [76, 78],
    forces: [cour([[40, 440], [130, 440], [320, 320], [230, 320]], NE, 240), cour([[230, 290], [320, 290], [130, 150], [40, 150]], NW, 240)], bumps: [{ x: 180, y: 304, r: 14 }],
  },
  { // des bandes qui poussent de travers entre des murets penchés
    id: 'persiennes', name: 'Les Persiennes', theme: 'plage', diff: 4, limit: 90, tip: 'Chaque muret penché s’accompagne de son courant. Bien pris, ils se relaient jusqu’en haut.',
    outline: box(24, 24, 336, 576), tee: [44, 500, 272, 58], start: [180, 530], hole: [286, 72],
    bars: [mur([24, 420], [210, 350]), mur([336, 270], [150, 200])], forces: [cour([[24, 356], [210, 286], [210, 332], [24, 402]], NE, 200), cour([[336, 206], [150, 136], [150, 182], [336, 252]], NW, 200)],
  },
  // --- presque tout en pente
  { // un long versant à remonter, deux terrasses pour souffler
    id: 'versant', name: 'Le Versant', theme: 'montagne', diff: 3, limit: 85, tip: 'Tout redescend. La terrasse du milieu retient ta balle : inutile de tout monter d’un coup.',
    outline: cut(24, 24, 336, 576, 24), tee: [70, 510, 220, 50], start: [180, 536], hole: [180, 76],
    forces: [cour([24, 350, 312, 130], DOWN, 170), cour([24, 140, 312, 120], DOWN, 170)],
  },
  { // les courants ramènent vers le centre : une cuvette
    id: 'cuvette', name: 'La Cuvette', theme: 'jardin', diff: 1, limit: 65, tip: 'Tout glisse vers le centre. Même un tir approximatif peut finir au fond.',
    outline: cut(24, 60, 336, 560, 50), tee: [90, 486, 180, 56], start: [180, 520], hole: [180, 250],
    forces: [cour([[44, 90], [316, 90], [206, 214], [154, 214]], DOWN, 180), cour([[44, 410], [316, 410], [206, 286], [154, 286]], UP, 180), cour([[36, 100], [36, 400], [146, 276], [146, 224]], RIGHT, 180), cour([[324, 100], [324, 400], [214, 276], [214, 224]], LEFT, 180)],
  },
  { // l'inverse : le trou au sommet d'une bosse
    id: 'dome', name: 'Le Dôme', theme: 'desert', diff: 4, limit: 90, tip: 'Le trou est au sommet : trop court, tu redescends. Il faut juste assez d’élan, bien droit.',
    outline: cut(24, 60, 336, 560, 50), tee: [70, 490, 220, 54], start: [180, 520], hole: [180, 262],
    forces: [cour([[84, 140], [276, 140], [214, 226], [146, 226]], UP, 170), cour([[84, 384], [276, 384], [214, 298], [146, 298]], DOWN, 170), cour([[72, 152], [72, 372], [140, 292], [140, 232]], LEFT, 170), cour([[288, 152], [288, 372], [220, 292], [220, 232]], RIGHT, 170)],
  },
  { // un anneau qui tourne autour d'un trou au calme
    id: 'manege', name: 'Le Manège', theme: 'chateau', diff: 3, limit: 85, tip: 'L’anneau tourne sans fin. Entre dedans et sors au bon moment, ou coupe tout droit avec force.',
    outline: cut(24, 60, 336, 560, 60), tee: [90, 496, 180, 48], start: [180, 520], hole: [180, 262],
    forces: [cour([[60, 142], [260, 142], [220, 202], [100, 202]], RIGHT, 200), cour([[300, 142], [300, 342], [240, 302], [240, 182]], DOWN, 200), cour([[300, 382], [100, 382], [140, 322], [260, 322]], LEFT, 200), cour([[60, 382], [60, 182], [120, 222], [120, 342]], UP, 200)],
  },
  // --- circuits à rebonds
  { // quatre pans coupés se renvoient la balle
    id: 'ricochet', name: 'Le Ricochet', theme: 'usine', diff: 3, limit: 80, tip: 'Tire droit vers le haut contre un pan coupé : les autres font le reste.',
    outline: [[24, 96], [96, 24], [264, 24], [336, 96], [336, 504], [264, 576], [24, 576]], tee: [32, 470, 96, 92], start: [66, 520], hole: [292, 330],
    solids: [{ p: box(150, 180, 230, 460) }], bumps: [{ x: 292, y: 250, r: 13, m: 'rubber' }],
  },
  { // couloir plié trois fois, un miroir à chaque coude
    id: 'miroirs', name: 'Les Trois Miroirs', theme: 'neige', diff: 4, limit: 90, tip: 'Un miroir à chaque coude. Un tir franc, bien au milieu du couloir, les prend tous.',
    outline: [[24, 576], [24, 366], [76, 314], [230, 314], [230, 286], [76, 286], [24, 234], [24, 24], [128, 24], [128, 196], [284, 196], [336, 248], [336, 352], [284, 404], [128, 404], [128, 576]], tee: [34, 470, 84, 92], start: [76, 524], hole: [76, 72],
  },
  { // triangle de bornes élastiques au centre d'un terrain nu
    id: 'trefle', name: 'Le Trèfle', theme: 'foret', diff: 2, limit: 70, tip: 'Trois bornes élastiques gardent le trou. Entre elles, trois portes.',
    outline: cut(24, 24, 336, 576, 60), tee: [90, 490, 180, 66], start: [180, 526], hole: [180, 196],
    bumps: [{ x: 180, y: 262, r: 20, m: 'rubber' }, { x: 122, y: 164, r: 20, m: 'rubber' }, { x: 238, y: 164, r: 20, m: 'rubber' }],
  },
  // --- îlots
  { // grands nénuphars, des passerelles courtes
    id: 'nenuphars', name: 'Les Nénuphars', theme: 'jardin', diff: 4, limit: 90, tip: 'De feuille en feuille. Les passerelles sont courtes : vise le centre de la suivante.',
    outline: box(24, 24, 336, 576), tee: [58, 492, 110, 56], start: [112, 520], hole: [106, 88],
    grounds: [eau({ rect: [24, 24, 312, 552] }), { s: 'grass', poly: cut(36, 430, 214, 568, 30) }, { s: 'grass', circle: [246, 330, 78] }, { s: 'grass', circle: [112, 212, 72] }, { s: 'grass', poly: cut(44, 34, 316, 134, 30) }, { s: 'grass', poly: [[122, 446], [182, 486], [246, 388], [186, 348]], look: 'planks' }, { s: 'grass', poly: [[186, 344], [230, 290], [160, 196], [116, 250]], look: 'planks' }, pont(78, 124, 60, 34)],
  },
  { // archipel ouvert, chaque pont a son courant de côté
    id: 'derive', name: 'La Dérive', theme: 'iles', diff: 4, limit: 95, tip: 'Sur les ponts, l’herbe pousse vers le vide. Passe vite, ou vise le bord opposé.',
    outline: box(16, 16, 344, 584), tee: [92, 492, 176, 60], start: [180, 524], hole: [180, 84],
    grounds: [mer, { s: 'grass', poly: cut(66, 456, 294, 566, 26) }, { s: 'grass', poly: cut(66, 246, 294, 346, 26) }, { s: 'grass', poly: cut(66, 36, 294, 136, 26) }, { s: 'grass', rect: [106, 340, 148, 122] }, { s: 'grass', rect: [106, 130, 148, 122] }],
    forces: [cour([106, 364, 148, 74], RIGHT, 110), cour([106, 156, 148, 72], LEFT, 110)],
  },
  // --- raccourcis risqués
  { // la digue file droit au trou ; la rive fait le tour
    id: 'digue', name: 'La Digue', theme: 'plage', diff: 3, limit: 85, tip: 'La digue va droit au trou, avec de l’eau des deux côtés. La rive de gauche est large et tranquille.',
    outline: box(24, 24, 336, 576), tee: [150, 494, 176, 62], start: [258, 526], hole: [258, 84],
    grounds: [eau({ rect: [140, 170, 196, 280] }), pont(240, 166, 36, 288)],
  },
  { // deux portes : l'étroite avec le courant, la large contre lui
    id: 'estuaire', name: 'L’Estuaire', theme: 'desert', diff: 3, limit: 85, tip: 'Les deux courants se rejoignent au goulot. Au-delà, l’eau attend ceux qui poussent trop fort.',
    outline: box(24, 24, 336, 576), tee: [44, 500, 272, 58], start: [180, 530], hole: [180, 120],
    forces: [cour([[24, 440], [150, 440], [150, 300], [24, 380]], NE, 200), cour([[336, 440], [210, 440], [210, 300], [336, 380]], NW, 200)],
    grounds: [eau({ poly: [[24, 366], [142, 290], [142, 240], [24, 240]] }), eau({ poly: [[336, 366], [218, 290], [218, 240], [336, 240]] }), eau({ rect: [100, 24, 160, 34] })],
  },
  { // couloir court à contre-courant, ou grand tour porté
    id: 'boucle', name: 'La Boucle', theme: 'foret', diff: 3, limit: 85, tip: 'À gauche, trois fois plus court mais à contre-courant. À droite, l’herbe te porte jusqu’au fond.',
    outline: cut(24, 24, 336, 576, 40), tee: [56, 500, 150, 56], start: [100, 528], hole: [84, 90],
    solids: [{ p: cut(136, 150, 220, 440, 20) }], forces: [cour([32, 190, 98, 210], DOWN, 230), cour([228, 190, 98, 230], UP, 220), cour([140, 52, 90, 84], LEFT, 200)],
  },
  // --- terrains très ouverts
  { // rien, sauf un courant qui traverse
    id: 'prairie', name: 'La Prairie', theme: 'foret', diff: 1, limit: 60, tip: 'Un grand pré, un seul courant. Le trou en un coup est à portée de tous.',
    outline: cut(24, 24, 336, 576, 36), tee: [60, 494, 240, 62], start: [180, 526], hole: [110, 110],
    forces: [cour([24, 250, 312, 90], RIGHT, 200)],
  },
  { // le courant s'ouvre en éventail : seule la ligne du milieu est neutre
    id: 'eventail', name: 'L’Éventail', theme: 'montagne', diff: 3, limit: 80, tip: 'Pile au milieu, rien ne pousse. Un peu à côté, tout t’écarte.',
    outline: box(24, 24, 336, 576), tee: [80, 494, 200, 62], start: [180, 526], hole: [180, 90],
    forces: [cour([[172, 420], [172, 180], [40, 180], [120, 420]], LEFT, 180), cour([[188, 420], [188, 180], [320, 180], [240, 420]], RIGHT, 180)],
  },
  { // coude porté : tire droit, le courant tourne pour toi
    id: 'virage', name: 'Le Virage Porté', theme: 'jardin', diff: 2, limit: 70, tip: 'Tire tout droit : dans le coude, l’herbe tourne avec toi jusqu’au trou.',
    outline: [[24, 576], [24, 84], [84, 24], [336, 24], [336, 190], [190, 190], [190, 576]], tee: [40, 484, 134, 74], start: [107, 524], hole: [290, 108],
    forces: [cour([[32, 270], [182, 270], [182, 190], [32, 120]], UP, 200), cour([[44, 98], [182, 180], [236, 180], [236, 40], [90, 40]], RIGHT, 210)],
  },
  { // trois portes alignées, de plus en plus fines
    id: 'mire', name: 'La Mire', theme: 'neige', diff: 2, limit: 65, tip: 'Trois portes dans l’axe. Un tir parfait les traverse toutes et tombe au fond.',
    outline: box(60, 24, 300, 576), tee: [84, 496, 192, 60], start: [180, 526], hole: [180, 84],
    bars: [mur([60, 390], [128, 390], 6), mur([232, 390], [300, 390], 6), mur([60, 280], [140, 280], 6), mur([220, 280], [300, 280], 6), mur([60, 170], [148, 170], 6), mur([212, 170], [300, 170], 6)],
  },
  { // glace au centre, courant qui rattrape
    id: 'glissade', name: 'La Grande Glissade', theme: 'neige', diff: 3, limit: 80, tip: 'Sur la glace, rien ne freine. Le courant du fond te ramène doucement vers le trou.',
    outline: cut(24, 24, 336, 576, 30), tee: [70, 500, 220, 56], start: [180, 530], hole: [180, 160],
    grounds: [{ s: 'ice', rect: [24, 230, 312, 230] }], forces: [cour([[34, 44], [326, 44], [240, 124], [120, 124]], DOWN, 190)], bumps: [{ x: 180, y: 344, r: 22, m: roc }],
  },
];
/** En jeu : ceux dont la forme ou les courants portent vraiment la balle. Les autres sont en refonte. */
const PLAY = ['tresse', 'escalator', 'eclair', 'cuvette', 'manege', 'ricochet', 'miroirs', 'nenuphars', 'dome', 'boucle', 'virage', 'glissade'];
export const TERRAINS3 = LOT.filter((c) => PLAY.includes(c.id));
