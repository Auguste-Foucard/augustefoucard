import { mirror, type Course, type V } from './course.ts';
import { apprete } from './couloirs.ts';
import { TERRAINS } from './terrains.ts';
import { TERRAINS2 } from './terrains2.ts';
import { TERRAINS3 } from './terrains3.ts';
import { oval, rond, TERRAINS4 } from './terrains4.ts';
import { TERRAINS5 } from './terrains5.ts';
import { TERRAINS6 } from './terrains6.ts';
import { TERRAINS7 } from './terrains7.ts';
import { TERRAINS8 } from './terrains8.ts';
import { TERRAINS9 } from './terrains9.ts';
import { TERRAINS10 } from './terrains10.ts';
import { revoir } from './retouches.ts';

/**
 * Les parcours. Repère : 360 × 600, le départ est en bas.
 * Chaque terrain propose au moins une ligne sûre et une ligne risquée, plus rapide.
 */
export const CLASSICS: Course[] = [
  {
    id: 'potager', name: 'Le Potager', theme: 'jardin', diff: 1, limit: 75,
    tip: 'Le pan coupé en haut à gauche renvoie un tir puissant droit vers le trou.',
    outline: [[24, 158], [24, 576], [158, 576], [158, 352], [252, 206], [336, 206], [336, 24], [158, 24]],
    tee: [32, 452, 118, 110], start: [92, 528], hole: [286, 104],
    grounds: [{ s: 'sand', circle: [214, 214, 34] }, { s: 'sand', circle: [48, 250, 30] }],
    bumps: [{ x: 92, y: 372, r: 17 }],
    bars: [{ a: [236, 62], b: [236, 88], r: 5 }],
  },
  {
    id: 'maree', name: 'Marée Basse', theme: 'plage', diff: 2, limit: 80,
    tip: 'Place-toi à gauche : le ponton de bois pointe exactement vers le trou.',
    outline: [[66, 22], [294, 22], [338, 66], [338, 534], [294, 578], [66, 578], [22, 534], [22, 66]],
    tee: [60, 486, 240, 66], start: [206, 530], hole: [264, 82],
    grounds: [
      { s: 'sand', rect: [22, 200, 58, 170] },
      { s: 'water', poly: [[104, 176], [250, 160], [282, 230], [288, 330], [262, 412], [160, 432], [92, 408], [78, 300]] },
      { s: 'grass', poly: [[114, 438], [143, 444], [250, 168], [221, 156]], look: 'planks' },
      { s: 'sand', circle: [206, 78, 24] },
    ],
    bumps: [{ x: 314, y: 296, r: 9, m: 'rubber' }, { x: 40, y: 150, r: 10, m: 'rubber' }],
  },
  {
    id: 'chenes', name: 'Sous les Chênes', theme: 'foret', diff: 2, limit: 80,
    tip: 'Une seule ligne traverse la futaie d’un trait. Le tronc couché se contourne ou se joue en bande.',
    outline: [[60, 20], [300, 20], [340, 60], [340, 580], [20, 580], [20, 60]],
    tee: [40, 494, 280, 66], start: [180, 540], hole: [180, 72],
    grounds: [{ s: 'mud', poly: [[20, 236], [78, 226], [104, 262], [92, 330], [20, 346]] }, { s: 'mud', circle: [286, 420, 36] }],
    bumps: [{ x: 96, y: 440, r: 26 }, { x: 206, y: 418, r: 30 }, { x: 146, y: 306, r: 24 }, { x: 262, y: 300, r: 28 }, { x: 74, y: 178, r: 22 }, { x: 202, y: 196, r: 26 }, { x: 306, y: 186, r: 18 }],
    bars: [{ a: [134, 122], b: [222, 122], r: 9 }],
  },
  {
    id: 'dunes', name: 'Dunes Mouvantes', theme: 'desert', diff: 3, limit: 90,
    tip: 'La pente du milieu tire vers le sable. Joue les bandes pour enchaîner les deux passages.',
    outline: [[22, 60], [22, 576], [338, 576], [338, 24], [58, 24]],
    tee: [36, 440, 120, 122], start: [84, 526], hole: [292, 92],
    grounds: [{ s: 'sand', rect: [22, 262, 62, 134] }, { s: 'sand', poly: [[196, 24], [244, 24], [236, 128], [186, 120]] }],
    forces: [{ k: 'slope', rect: [96, 244, 242, 156], dir: [-1, 0], f: 190 }],
    bars: [{ a: [22, 410], b: [206, 410], r: 7 }, { a: [338, 232], b: [166, 232], r: 7 }],
    bumps: [{ x: 292, y: 478, r: 12, m: 'rubber' }, { x: 62, y: 128, r: 13, m: 'rubber' }],
  },
  {
    id: 'col', name: 'Le Col du Vent', theme: 'montagne', diff: 3, limit: 90,
    tip: 'Franchis le col d’un seul tir franc, ou contourne par les vallées. Surveille les rafales à droite.',
    outline: [[92, 22], [268, 22], [338, 96], [338, 506], [268, 578], [92, 578], [22, 506], [22, 96]],
    tee: [92, 484, 176, 82], start: [180, 530], hole: [180, 84],
    solids: [{ p: [[96, 246], [96, 384], [82, 400], [70, 384], [70, 246], [82, 230]], m: 'stone' }, { p: [[264, 246], [264, 384], [278, 400], [290, 384], [290, 246], [278, 230]], m: 'stone' }],
    grounds: [{ s: 'mud', rect: [22, 270, 48, 80] }],
    forces: [
      { k: 'slope', rect: [96, 306, 168, 104], dir: [0, 1], f: 430 },
      { k: 'slope', rect: [96, 206, 168, 70], dir: [0, -1], f: 200 },
      { k: 'wind', rect: [290, 226, 48, 190], dir: [0, 1], f: 620, pulse: [3.4, 1.7] },
    ],
    bars: [{ a: [146, 128], b: [170, 142], r: 5, m: 'stone' }, { a: [214, 128], b: [190, 142], r: 5, m: 'stone' }],
  },
  {
    id: 'lac', name: 'La Banquise', theme: 'neige', diff: 3, limit: 90,
    tip: 'Sur la glace, un quart de puissance suffit souvent. Les trous d’eau ne pardonnent pas.',
    outline: [[98, 22], [262, 22], [338, 98], [338, 502], [262, 578], [98, 578], [22, 502], [22, 98]],
    tee: [94, 498, 172, 64], start: [180, 544], hole: [180, 104],
    grounds: [
      { s: 'ice', rect: [22, 22, 316, 470] }, { s: 'grass', circle: [180, 104, 32] },
      { s: 'water', circle: [104, 246, 27] }, { s: 'water', circle: [262, 326, 31] }, { s: 'water', circle: [128, 404, 22] },
      { s: 'sand', poly: [[22, 98], [98, 22], [128, 22], [22, 150]] }, { s: 'sand', poly: [[338, 98], [262, 22], [232, 22], [338, 150]] },
    ],
    solids: [{ p: [[156, 262], [204, 250], [214, 282], [166, 294]], m: 'stone' }],
    bumps: [{ x: 236, y: 182, r: 13 }],
  },
  {
    id: 'archipel', name: 'L’Archipel', theme: 'iles', diff: 4, limit: 100,
    tip: 'Le portail est sûr mais long. Les deux pontons sont plus courts, étroits et décalés : mieux vaut s’arrêter sur l’îlot.',
    outline: [[16, 16], [344, 16], [344, 584], [16, 584]],
    tee: [102, 480, 182, 72], start: [180, 536], hole: [226, 92],
    grounds: [
      { s: 'water', rect: [0, 0, 360, 600] },
      { s: 'grass', poly: [[70, 466], [290, 466], [316, 500], [304, 566], [56, 566], [44, 500]] },
      { s: 'grass', poly: [[34, 236], [104, 220], [128, 262], [124, 362], [92, 390], [34, 372]] },
      { s: 'grass', poly: [[60, 234], [94, 226], [94, 160], [60, 160]], look: 'planks' },
      { s: 'grass', poly: [[46, 56], [80, 34], [292, 34], [320, 62], [316, 146], [286, 172], [60, 172], [40, 142]] },
      { s: 'grass', rect: [156, 356, 30, 114], look: 'planks' }, { s: 'grass', rect: [214, 168, 28, 124], look: 'planks' },
      { s: 'grass', poly: [[150, 296], [216, 282], [250, 312], [240, 358], [180, 372], [146, 344]] },
    ],
    bars: [
      { a: [56, 566], b: [304, 566], r: 5 }, { a: [44, 500], b: [56, 566], r: 5 }, { a: [316, 500], b: [304, 566], r: 5 }, { a: [70, 466], b: [44, 500], r: 5 }, { a: [290, 466], b: [316, 500], r: 5 },
      { a: [80, 34], b: [292, 34], r: 5 }, { a: [292, 34], b: [320, 62], r: 5 }, { a: [320, 62], b: [316, 146], r: 5 }, { a: [80, 34], b: [46, 56], r: 5 }, { a: [46, 56], b: [40, 142], r: 5 },
      { a: [34, 236], b: [34, 372], r: 5 }, { a: [34, 372], b: [92, 390], r: 5 }, { a: [92, 390], b: [124, 362], r: 5 },
    ],
    bumps: [{ x: 176, y: 104, r: 13, m: 'rubber' }],
    portals: [{ a: [82, 512], b: [76, 340], twoWay: true }],
  },
  {
    id: 'herse', name: 'La Herse', theme: 'chateau', diff: 4, limit: 100, edge: 'stone',
    tip: 'Tire quand la herse se lève. Le chemin de ronde à droite est toujours ouvert.',
    outline: [[22, 24], [338, 24], [338, 576], [22, 576]],
    tee: [40, 484, 280, 76], start: [120, 530], hole: [96, 84],
    solids: [
      { p: [[22, 392], [84, 392], [84, 416], [22, 416]], m: 'stone' }, { p: [[156, 392], [272, 392], [272, 416], [156, 416]], m: 'stone' },
      { p: [[86, 196], [180, 196], [180, 220], [86, 220]], m: 'stone' }, { p: [[250, 196], [338, 196], [338, 220], [250, 220]], m: 'stone' },
    ],
    movers: [
      { k: 'gate', a: [88, 404], b: [152, 404], r: 5, period: 3.2, open: 1.5 },
      { k: 'gate', a: [184, 208], b: [246, 208], r: 5, period: 3.2, open: 1.5, phase: 0.55 },
      { k: 'slide', a: [150, 122], b: [150, 150], r: 7, move: [0, -80], period: 3 },
    ],
    grounds: [{ s: 'mud', circle: [54, 300, 30] }, { s: 'mud', rect: [272, 392, 66, 24] }],
    bumps: [{ x: 214, y: 306, r: 20, m: 'stone' }, { x: 312, y: 300, r: 11, m: 'rubber' }],
  },
  {
    id: 'volcan', name: 'La Bouche du Volcan', theme: 'volcan', diff: 5, limit: 110,
    tip: 'Le trou est au cœur du cratère : par la passerelle nord, ou par celle de l’ouest, gardée par la barre tournante.',
    outline: [[84, 22], [276, 22], [338, 84], [338, 516], [276, 578], [84, 578], [22, 516], [22, 84]],
    tee: [86, 480, 188, 82], start: [180, 536], hole: [180, 250],
    grounds: [
      { s: 'water', circle: [180, 250, 100] }, { s: 'grass', circle: [180, 250, 55] }, { s: 'grass', rect: [161, 140, 38, 66], look: 'planks' }, { s: 'grass', rect: [74, 235, 58, 34], look: 'planks' },
      { s: 'sand', poly: [[84, 22], [130, 22], [22, 130], [22, 84]] }, { s: 'sand', poly: [[276, 22], [230, 22], [338, 130], [338, 84]] },
    ],
    bars: [{ a: [137, 274], b: [155, 297], r: 5, m: 'stone' }, { a: [155, 297], b: [205, 297], r: 5, m: 'stone' }, { a: [205, 297], b: [223, 274], r: 5, m: 'stone' }],
    bumps: [{ x: 180, y: 82, r: 14, m: 'rubber' }],
    movers: [{ k: 'spin', c: [49, 250], len: 20, r: 5, arms: 2, period: 2.6 }, { k: 'spin', c: [311, 250], len: 20, r: 5, arms: 2, period: -2.6 }],
  },
  {
    id: 'engrenage', name: 'L’Engrenage', theme: 'usine', diff: 5, limit: 110,
    tip: 'La trappe entre les deux couloirs s’ouvre une seconde sur quatre. À toi de saisir ta chance.',
    outline: [[56, 22], [304, 22], [338, 56], [338, 578], [22, 578], [22, 56]],
    tee: [30, 450, 132, 112], start: [104, 540], hole: [262, 526],
    solids: [{ p: [[170, 190], [190, 190], [190, 420], [170, 420]] }, { p: [[170, 484], [190, 484], [190, 578], [170, 578]] }],
    forces: [
      { k: 'belt', rect: [76, 240, 94, 110], dir: [0, 1], f: 70 }, { k: 'boost', rect: [28, 330, 34, 90], dir: [0, -1], f: 620 },
      { k: 'belt', rect: [190, 400, 148, 42], dir: [1, 0], f: 80 },
    ],
    grounds: [{ s: 'ice', rect: [22, 56, 316, 74] }, { s: 'sand', rect: [286, 484, 52, 94] }],
    movers: [
      { k: 'spin', c: [180, 96], len: 52, r: 6, arms: 4, period: 6 },
      { k: 'slide', a: [214, 300], b: [250, 300], r: 7, move: [66, 0], period: 2.8 },
      { k: 'gate', a: [180, 426], b: [180, 478], r: 5, period: 4, open: 1.15 },
    ],
    bumps: [{ x: 226, y: 480, r: 11, m: 'rubber' }],
  },
];

/** Tous les parcours permanents : les dix premiers, puis ceux de terrains.ts, terrains2.ts et terrains3.ts. */
/** Tous les parcours, y compris les parcours retirés (`old`) : leurs records et l'historique gardent leur nom. */
/** Tels qu'ils sont écrits, avant préparation. */
export const BRUTS: Course[] = [...[...CLASSICS, ...TERRAINS, ...TERRAINS2, ...TERRAINS3].map(revoir), ...TERRAINS4, ...TERRAINS5, ...TERRAINS6, ...TERRAINS7, ...TERRAINS8, ...TERRAINS9, ...TERRAINS10];
export const EVERY: Course[] = BRUTS.map(apprete);
/** Ceux que l'on joue. */
export const COURSES = EVERY.filter((c) => !c.old);
const byId = new Map<string, Course>();
/** Rend un parcours jouable par son identifiant. Les événements ajoutent les leurs par ici, sans toucher à COURSES. */
export function addCourse(c: Course) { byId.set(c.id, c); const m = mirror(c); byId.set(m.id, m); }
EVERY.forEach(addCourse);
/** Terrains de départage : pas de trou (rangé hors du terrain), une cible. Ils ne font pas partie des parcours. */
const NOWHERE: V = [-900, -900], cible = (id: string, theme: Course['theme'], target: V, o: Partial<Course>): Course => ({ id, name: 'Départage', theme, diff: 1, tip: '', limit: 60, outline: [[22, 40], [338, 40], [338, 580], [22, 580]], start: [180, 544], tee: [44, 486, 272, 72], hole: NOWHERE, target, tie: true, ...o });
export const TIES: Course[] = [cible('cible1', 'jardin', [180, 180], { bars: [{ a: [146, 352], b: [214, 352], r: 6 }] }),
  cible('cible2', 'plage', [180, 190], { bumps: [{ x: 90, y: 330, r: 15, m: 'rubber' }, { x: 270, y: 330, r: 15, m: 'rubber' }] }),
  cible('cible3', 'montagne', [136, 190], { bars: [{ a: [22, 372], b: [150, 372], r: 6 }] }),
  // Terrain nu ; eau juste derrière la cible ; pan incliné qui oblige à une bande.
  cible('cible4', 'desert', [180, 170], {}),
  cible('cible5', 'plage', [180, 236], { grounds: [{ s: 'water', rect: [22, 40, 316, 84] }] }),
  cible('cible6', 'chateau', [214, 200], { edge: 'stone', bars: [{ a: [90, 390], b: [270, 350], r: 6, m: 'stone' }] }),
  // Tout près : un geste court et dosé, dans une petite cour ronde ; ou au milieu du sable, qui arrête net.
  cible('cible7', 'jardin', [180, 330], { outline: oval(180, 360, 158, 220, 36), tee: [128, 496, 104, 44], start: [180, 530] }),
  cible('cible8', 'desert', [180, 262], { grounds: [{ s: 'sand', circle: [180, 262, 116] }, { s: 'grass', circle: [180, 262, 62] }] }),
  // Loin : il faut appuyer, et le moindre écart se voit.
  cible('cible9', 'foret', [180, 330], { size: [360, 840], outline: rond(22, 40, 338, 820, 60), start: [180, 780], tee: [80, 726, 200, 66], bumps: [{ x: 78, y: 560, r: 15, m: 'rubber' }, { x: 282, y: 560, r: 15, m: 'rubber' }] }),
  // Très loin : les accélérateurs portent la balle, à condition de passer dessus.
  cible('cible10', 'usine', [180, 226], { size: [360, 960], outline: rond(22, 40, 338, 940, 60), start: [180, 900], tee: [80, 846, 200, 66], forces: [{ k: 'boost', rect: [110, 600, 140, 90], dir: [0, -1], f: 640 }], grounds: [{ s: 'sand', rect: [22, 590, 60, 110] }, { s: 'sand', rect: [278, 590, 60, 110] }] }),
  // En angle : le pan coupé renvoie la balle vers la cible.
  cible('cible11', 'chateau', [336, 160], { size: [540, 600], outline: [[122, 40], [518, 40], [518, 280], [222, 280], [222, 580], [22, 580], [22, 140]], start: [122, 480], tee: [44, 430, 156, 100] }),
  // En diagonale, d'un coin à l'autre d'un grand pré.
  cible('cible12', 'jardin', [312, 200], { size: [480, 660], outline: rond(22, 40, 458, 640, 70), start: [120, 560], tee: [70, 520, 130, 70], bumps: [{ x: 250, y: 400, r: 20, m: 'stone' }] }),
  // Glace, pont, dévers, passage entre deux murs, et bloc à contourner par une bande.
  cible('cible13', 'neige', [180, 170], { grounds: [{ s: 'ice', rect: [22, 280, 316, 130] }] }),
  cible('cible14', 'plage', [180, 176], { grounds: [{ s: 'water', rect: [22, 306, 316, 110] }, { s: 'grass', look: 'planks', rect: [124, 296, 112, 130] }] }),
  cible('cible15', 'montagne', [196, 186], { forces: [{ k: 'slope', rect: [22, 300, 316, 130], dir: [1, 0], f: 95 }] }),
  cible('cible16', 'volcan', [180, 262], { size: [360, 780], outline: rond(22, 40, 338, 760, 60), start: [180, 716], tee: [80, 664, 200, 66], bars: [{ a: [22, 500], b: [118, 470], r: 6, m: 'stone' }, { a: [338, 500], b: [242, 470], r: 6, m: 'stone' }] }),
  cible('cible17', 'plage', [180, 214], { solids: [{ p: [[142, 356], [218, 356], [218, 384], [142, 384]] }] }),
  cible('cible18', 'usine', [180, 158], { bumps: [{ x: 180, y: 360, r: 17, m: 'rubber' }, { x: 100, y: 292, r: 15, m: 'rubber' }, { x: 260, y: 292, r: 15, m: 'rubber' }] }),
  // Longs tie-breaks : la cible ne s'atteint qu'en plusieurs tirs. Chicane ; demi-tour ; angle et pont ; zigzag ; sable ; escalier de blocs.
  cible('cible19', 'jardin', [180, 216], { size: [360, 960], outline: rond(22, 40, 338, 940, 60), start: [180, 890], tee: [80, 836, 200, 66], solids: [{ p: [[22, 690], [226, 690], [226, 720], [22, 720]] }, { p: [[134, 440], [338, 440], [338, 470], [134, 470]] }] }),
  cible('cible20', 'chateau', [232, 468], { edge: 'stone', size: [360, 600], outline: [[50, 24], [310, 24], [336, 50], [336, 576], [128, 576], [128, 170], [112, 170], [112, 576], [24, 576], [24, 50]], start: [68, 536], tee: [36, 502, 64, 56] }),
  cible('cible21', 'plage', [230, 130], { size: [360, 600], outline: [[52, 24], [336, 24], [336, 238], [146, 238], [146, 576], [24, 576], [24, 52]], start: [85, 536], tee: [38, 500, 94, 56], grounds: [{ s: 'water', rect: [24, 330, 122, 62] }, { s: 'grass', look: 'planks', rect: [54, 322, 62, 78] }] }),
  cible('cible22', 'montagne', [130, 130], { size: [360, 600], outline: [[24, 24], [236, 24], [236, 236], [312, 236], [336, 260], [336, 576], [210, 576], [210, 372], [48, 372], [24, 348]], start: [273, 536], tee: [224, 500, 98, 56] }),
  // Le même, avec un mur qui ferme la diagonale : il remplace cible22, trop souvent fini en un tir. L'ancien reste pour les replays.
  cible('cible29', 'montagne', [130, 130], { size: [360, 600], outline: [[24, 24], [236, 24], [236, 236], [312, 236], [336, 260], [336, 576], [210, 576], [210, 372], [48, 372], [24, 348]], start: [273, 536], tee: [224, 500, 98, 56], bars: [{ a: [236, 240], b: [108, 300], r: 6 }] }),
  cible('cible23', 'desert', [180, 216], { size: [360, 960], outline: rond(22, 40, 338, 940, 60), start: [180, 890], tee: [80, 836, 200, 66], grounds: [{ s: 'sand', rect: [22, 640, 200, 100] }, { s: 'sand', rect: [138, 440, 200, 100] }], bars: [{ a: [120, 590], b: [240, 590], r: 6 }] }),
  cible('cible24', 'usine', [349, 204], { size: [540, 900], outline: rond(30, 40, 510, 860, 60), start: [140, 806], tee: [70, 750, 150, 76], solids: [{ p: [[30, 600], [300, 600], [300, 640], [30, 640]] }, { p: [[220, 372], [510, 372], [510, 410], [220, 410]] }], bumps: [{ x: 400, y: 530, r: 18, m: 'rubber' }] }),
  // Quatre de plus, tous en plusieurs tirs : cour du palais derrière son mur, détour par l'oasis, lacet et ruines. Les deux premiers sont dans les Dunes d'Arabie.
  cible('cible25', 'desert', [180, 146], { size: [360, 600], outline: [[72, 24], [288, 24], [336, 72], [336, 576], [24, 576], [24, 72]], start: [180, 536], tee: [110, 502, 140, 56], bars: [{ a: [24, 420], b: [236, 420], r: 6 }, { a: [124, 308], b: [336, 308], r: 6 }] }),
  cible('cible26', 'desert', [214, 142], { size: [360, 600], outline: [[72, 24], [300, 24], [336, 60], [336, 262], [172, 262], [172, 372], [300, 372], [336, 408], [336, 540], [300, 576], [60, 576], [24, 540], [24, 72]], start: [286, 500], tee: [232, 466, 90, 66], grounds: [{ s: 'sand', rect: [24, 300, 148, 70] }] }),
  cible('cible27', 'foret', [142, 134], { size: [360, 600], outline: [[52, 24], [236, 24], [264, 52], [264, 236], [336, 300], [336, 540], [300, 576], [60, 576], [24, 540], [24, 412], [200, 412], [200, 330], [24, 246], [24, 52]], start: [72, 530], tee: [46, 488, 92, 54], bumps: [{ x: 270, y: 486, r: 14, m: 'rubber' }] }),
  cible('cible28', 'volcan', [180, 142], { size: [360, 600], outline: rond(24, 24, 336, 576, 36), start: [180, 540], tee: [110, 510, 140, 48], solids: [{ p: [[104, 418], [256, 418], [256, 444], [104, 444]] }, { p: [[24, 300], [136, 300], [136, 326], [24, 326]] }, { p: [[224, 300], [336, 300], [336, 326], [224, 326]] }], bumps: [{ x: 76, y: 384, r: 13, m: 'rubber' }, { x: 284, y: 384, r: 13, m: 'rubber' }] }),
  // Cinq versions plus dures, presque toujours deux tirs ou plus, même pour les meilleurs : elles remplacent 19, 21, 23, 26 et 27, gardés pour les replays.
  cible('cible30', 'jardin', [180, 216], { size: [360, 960], outline: rond(22, 40, 338, 940, 60), start: [180, 890], tee: [80, 836, 200, 66], solids: [{ p: [[22, 724], [244, 724], [244, 752], [22, 752]] }, { p: [[116, 566], [338, 566], [338, 594], [116, 594]] }, { p: [[22, 400], [244, 400], [244, 428], [22, 428]] }] }),
  cible('cible31', 'plage', [230, 130], { size: [360, 600], outline: [[52, 24], [336, 24], [336, 238], [146, 238], [146, 576], [24, 576], [24, 52]], start: [85, 536], tee: [38, 500, 94, 56], grounds: [{ s: 'water', rect: [24, 340, 122, 62] }, { s: 'grass', look: 'planks', rect: [54, 332, 62, 78] }], bars: [{ a: [146, 242], b: [76, 262], r: 6 }, { a: [24, 446], b: [92, 446], r: 6 }, { a: [116, 24], b: [116, 172], r: 6 }] }),
  cible('cible32', 'desert', [180, 216], { size: [360, 960], outline: rond(22, 40, 338, 940, 60), start: [180, 890], tee: [80, 836, 200, 66], grounds: [{ s: 'sand', rect: [22, 600, 160, 90] }, { s: 'sand', rect: [178, 440, 160, 90] }], bars: [{ a: [22, 724], b: [246, 724], r: 6 }, { a: [114, 566], b: [338, 566], r: 6 }, { a: [22, 404], b: [246, 404], r: 6 }] }),
  cible('cible33', 'desert', [214, 142], { size: [360, 600], outline: [[72, 24], [300, 24], [336, 60], [336, 262], [172, 262], [172, 372], [300, 372], [336, 408], [336, 540], [300, 576], [60, 576], [24, 540], [24, 72]], start: [286, 500], tee: [232, 466, 90, 66], grounds: [{ s: 'sand', rect: [24, 300, 148, 70] }], bars: [{ a: [172, 264], b: [100, 264], r: 6 }, { a: [100, 24], b: [100, 204], r: 6 }, { a: [172, 372], b: [172, 500], r: 6 }] }),
  cible('cible34', 'foret', [142, 134], { size: [360, 600], outline: [[52, 24], [236, 24], [264, 52], [264, 236], [336, 300], [336, 540], [300, 576], [60, 576], [24, 540], [24, 412], [200, 412], [200, 330], [24, 246], [24, 52]], start: [72, 530], tee: [46, 488, 92, 54], bumps: [{ x: 270, y: 486, r: 14, m: 'rubber' }], bars: [{ a: [264, 238], b: [206, 272], r: 6 }, { a: [200, 412], b: [276, 412], r: 6 }, { a: [336, 330], b: [258, 330], r: 6 }] })];
TIES.map(apprete).forEach((c) => byId.set(c.id, c));
export const TARGETS = Array.from({ length: 28 }, (_, i) => 'cible' + ({ 18: 30, 20: 31, 21: 29, 22: 32, 25: 33, 26: 34 }[i] ?? i + 1));
/** Tie-breaks sur parcours de la version 5.14, retirés : les replays de ces parties retrouvent leur terrain. */
const OLD_TIES = { double: 'potager maree lagune nenuphars oasis pas-japonais chapelet', tech: 'cyclone antichambre balancier volcan herse paravent trefle', long: 'g-flipper l-ruines l-passerelles g-labyrinthe l-cour g-citadelle g-delta l-dedale g-caldeira', maitre: 'archipel dunes versant nautile embranchement l-ricochet' };
for (const [k, l] of Object.entries(OLD_TIES)) for (const id of l.split(' ')) byId.set(`${id}~tb-${k}`, { ...byId.get(id)!, id: `${id}~tb-${k}`, tie: true });
/** Variante décorée d'un parcours classique : même géométrie, même physique, seul l'habillage change. */
export function addDecorated(ev: string, deco: NonNullable<Course['deco']>) { for (const c of EVERY) byId.set(`${c.id}~${ev}`, { ...c, id: `${c.id}~${ev}`, deco }); }
/** Identifiant d'origine, sans variante miroir ni décor. */
export const baseId = (id: string) => id.split('~')[0];
export const hasCourse = (id: string) => byId.has(id);
export const course = (id: string): Course => byId.get(id) ?? COURSES[0];
