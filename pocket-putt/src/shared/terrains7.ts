import type { Bar, Course, Ground, Solid, V } from './course.ts';
import { bloc, curve, eau, flux, rond, tube, turbo } from './terrains4.ts';

/**
 * Huitième série : les longs voyages. Zigzags, dédales, spirales, ruines, dunes et passerelles, tous plus grands que l'écran.
 * Chacun a un chemin sûr et une ligne plus courte à oser. Les coins coupés à 45° renvoient un tir puissant dans le couloir suivant.
 */
const UP: V = [0, -1], LEFT: V = [-1, 0], RIGHT: V = [1, 0];
const rail = 'rail' as const;
/** Mur rectangulaire. */
const mur = (x: number, y: number, w: number, h: number, m?: Solid['m']): Solid => ({ p: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], ...(m ? { m } : {}) });
/** Coin coupé : triangle rectangle posé dans l'angle (x, y), qui renvoie la balle à angle droit. */
const coin = (x: number, y: number, dx: number, dy: number): Solid => ({ p: [[x, y], [x + dx, y], [x, y + dy]] });
const sable = (x: number, y: number, w: number, h: number): Ground => ({ s: 'sand', rect: [x, y, w, h] });
const ile = (x: number, y: number, w: number, h: number): Ground => ({ s: 'grass', rect: [x, y, w, h] });
/** Passerelle droite entre deux points, même en biais. */
const passe = (a: V, b: V, w: number): Ground => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = Math.round((-(b[1] - a[1]) / l) * w * 5) / 10, y = Math.round(((b[0] - a[0]) / l) * w * 5) / 10; return { s: 'grass', look: 'planks', poly: [[a[0] + x, a[1] + y], [b[0] + x, b[1] + y], [b[0] - x, b[1] - y], [a[0] - x, a[1] - y]] }; };
/** Murs d'un dédale, posés sur une grille : `h` = [ligne, de, à], `v` = [colonne, de, à], en cases. */
const dedale = (cw: number, ch: number, h: [number, number, number][], v: [number, number, number][], t = 14, o = 24): Solid[] => [...h.map(([r, a, b]) => mur(o + a * cw - (a ? t / 2 : 0), o + r * ch - t / 2, (b - a) * cw + (a ? t : t / 2), t)), ...v.map(([c, a, b]) => mur(o + c * cw - t / 2, o + a * ch - (a ? t / 2 : 0), t, (b - a) * ch + (a ? t : t / 2)))];
/** Mur continu qui suit une ligne brisée. */
const trait = (p: V[], r = 7): Bar[] => p.slice(1).map((b, i) => ({ a: p[i], b, r }));

const FUSEE = curve([[120, 1450], [120, 1200], [140, 980], [330, 830], [420, 640], [420, 430], [340, 270], [180, 200], [110, 110]], 6);
const FLEUVE = curve([[110, 1240], [110, 1080], [240, 990], [480, 1010], [660, 930], [650, 770], [470, 720], [250, 740], [115, 640], [130, 470], [300, 400], [520, 430], [665, 330], [640, 170], [470, 110], [270, 120], [120, 170]], 6);

export const TERRAINS7: Course[] = [
  { id: 'l-zigzag', name: 'Le Grand Zigzag', theme: 'jardin', diff: 3, limit: 170, size: [720, 1080], brick: true, tip: 'Six longues allées. Vise les coins coupés : un tir puissant tourne tout seul dans l’allée suivante.',
    outline: rond(24, 24, 696, 1056, 8), tee: [40, 920, 90, 110], start: [90, 975], hole: [90, 110], guide: [[90, 975], [630, 970], [630, 800], [90, 800], [90, 625], [630, 625], [630, 455], [90, 455], [90, 280], [630, 280], [630, 110], [90, 110]],
    solids: [mur(24, 877, 546, 14), mur(150, 705, 546, 14), mur(24, 533, 546, 14), mur(150, 361, 546, 14), mur(24, 189, 546, 14), coin(696, 1056, -90, -90), coin(24, 877, 90, -90), coin(24, 547, 90, 90), coin(696, 533, -90, -90), coin(696, 375, -90, 90), coin(24, 189, 90, 90), coin(696, 24, -90, 90)] },
  { id: 'l-dedale', name: 'Le Dédale de briques', theme: 'chateau', diff: 3, limit: 170, size: [720, 1080], brick: true, tip: 'À gauche, le chemin court et tortueux. À droite, la grande allée. La brèche, elle, demande un tir au millimètre.',
    outline: rond(24, 24, 696, 1050, 8), tee: [40, 955, 130, 80], start: [80, 995], hole: [640, 82], guide: [[80, 995], [300, 990], [300, 880], [80, 880], [80, 700], [80, 260], [300, 200], [300, 82], [640, 82]],
    solids: dedale(112, 114, [[8, 0, 2], [7, 1, 2.3], [7, 2.8, 4], [5, 1, 5], [3, 3, 6], [2, 1, 4], [1, 0, 2], [1, 3, 6]], [[4, 7, 8], [5, 4, 8], [1, 2, 5]]), forces: [turbo([590, 700, 100, 80], UP, 620)] },
  { id: 'l-ruines', name: 'Les Grandes Ruines', theme: 'montagne', diff: 3, limit: 150, size: [660, 1080], edge: 'stone', tip: 'Les murs ont des trous partout. Regarde par où sortir avant de choisir par où entrer.',
    outline: rond(24, 24, 636, 1056, 40), tee: [240, 960, 180, 56], start: [330, 1000], hole: [330, 105], guide: [[330, 1000], [130, 860], [290, 660], [110, 460], [310, 270], [330, 105]],
    solids: [mur(24, 850, 70, 26, 'stone'), mur(176, 850, 244, 26, 'stone'), mur(520, 850, 116, 26, 'stone'), mur(24, 650, 206, 26, 'stone'), mur(330, 650, 210, 26, 'stone'), mur(24, 450, 40, 26, 'stone'), mur(160, 450, 210, 26, 'stone'), mur(460, 450, 176, 26, 'stone'), mur(24, 260, 226, 26, 'stone'), mur(370, 260, 180, 26, 'stone'), bloc([[290, 740], [350, 730], [370, 790], [300, 800]], 'stone'), bloc([[420, 540], [480, 530], [490, 590], [430, 594]], 'stone')],
    bumps: [[130, 760, 16], [510, 760, 16], [230, 560, 16], [110, 350, 16], [440, 350, 18], [250, 350, 14], [220, 170, 16], [450, 170, 16]].map(([x, y, r]) => ({ x, y, r, m: 'stone' as const })) },
  { id: 'l-dunes', name: 'La Traversée des dunes', theme: 'desert', diff: 3, limit: 160, size: [660, 1200], tip: 'Le sable freine tout. Passe par les bandes d’herbe, ou traverse d’un seul tir bien appuyé.',
    outline: rond(24, 24, 636, 1176, 70), tee: [240, 1080, 180, 56], start: [330, 1120], hole: [330, 110], guide: [[330, 1120], [110, 930], [550, 690], [110, 440], [330, 110]],
    grounds: [sable(24, 860, 612, 130), sable(24, 600, 612, 150), sable(24, 340, 612, 140), sable(230, 190, 200, 50), ile(60, 850, 90, 150), ile(510, 590, 90, 170), ile(60, 330, 90, 160)],
    solids: [bloc([[270, 800], [390, 780], [420, 830], [300, 846]]), bloc([[200, 530], [340, 520], [350, 570], [230, 580]]), bloc([[430, 270], [520, 260], [530, 310], [440, 320]])], forces: [turbo([60, 880, 90, 80], UP, 520), turbo([510, 630, 90, 80], UP, 520), turbo([60, 370, 90, 80], UP, 520)] },
  { id: 'l-fusee', name: 'La Longue Glisse', theme: 'neige', diff: 2, limit: 130, size: [540, 1560], edge: rail, tip: 'Le courant t’emporte sur presque tout le parcours. Garde de l’élan : le dernier virage fait le reste.',
    outline: tube(FUSEE, 76), tee: [70, 1390, 100, 66], start: [120, 1430], hole: [116, 118], guide: FUSEE.filter((_, i) => i % 5 === 0 || i === FUSEE.length - 1),
    forces: [...flux(FUSEE.slice(6, 15), 36, 300), ...flux(FUSEE.slice(22, 31), 36, 300)] },
  { id: 'l-passerelles', name: 'Les Passerelles', theme: 'iles', diff: 4, limit: 160, size: [720, 1080], tip: 'Les larges ponts font le tour. La passerelle du milieu mène droit au trou, si tu vises parfaitement.',
    outline: rond(24, 24, 696, 1056, 40), tee: [280, 960, 160, 50], start: [360, 985], hole: [360, 115], guide: [[360, 985], [150, 810], [150, 560], [360, 560], [150, 310], [360, 115]],
    grounds: [eau({ rect: [0, 0, 720, 1080] }), ile(270, 930, 180, 100), ile(70, 740, 170, 150), ile(480, 740, 170, 150), ile(275, 490, 170, 150), ile(70, 250, 170, 150), ile(480, 250, 170, 150), ile(260, 50, 200, 140),
      passe([300, 950], [180, 840], 62), passe([420, 950], [540, 840], 62), passe([180, 790], [320, 590], 58), passe([540, 790], [400, 590], 58), passe([320, 540], [170, 360], 58), passe([400, 540], [550, 360], 58), passe([180, 300], [310, 140], 58), passe([540, 300], [410, 140], 58), passe([360, 950], [360, 620], 28), passe([360, 510], [360, 170], 28)] },
  { id: 'l-ricochet', name: 'Le Grand Ricochet', theme: 'usine', diff: 3, limit: 130, size: [720, 900], tip: 'Un seul bon tir contre les deux coins, et ta balle traverse tout le terrain.',
    outline: rond(24, 24, 696, 876, 8), tee: [40, 720, 110, 110], start: [90, 775], hole: [610, 130], guide: [[90, 775], [610, 770], [610, 450], [110, 450], [110, 130], [610, 130]],
    solids: [mur(24, 610, 470, 16), mur(226, 290, 470, 16), coin(696, 876, -150, -150), coin(24, 24, 150, 150), coin(696, 306, -110, 110), coin(24, 610, 110, -110)],
    forces: [turbo([300, 640, 80, 220], RIGHT, 700), turbo([340, 320, 80, 276], LEFT, 700), turbo([230, 40, 80, 240], RIGHT, 420)] },
  { id: 'l-odyssee', name: 'L’Odyssée', theme: 'plage', diff: 5, limit: 220, size: [780, 1380], brick: true, tip: 'Deux allées, une rivière, un désert, puis une dernière boucle. Prends ton temps, chaque étape a son raccourci.',
    outline: rond(24, 24, 756, 1356, 14), tee: [60, 1235, 120, 90], start: [110, 1280], hole: [390, 210], guide: [[110, 1280], [680, 1270], [680, 1090], [110, 1090], [110, 860], [390, 660], [680, 480], [680, 120], [100, 120], [110, 330], [390, 330], [390, 210]],
    grounds: [eau({ rect: [24, 820, 732, 90] }), passe([110, 926], [110, 804], 74), passe([600, 926], [600, 804], 34), sable(24, 560, 520, 150), sable(200, 40, 130, 90)],
    solids: [mur(24, 1172, 590, 14), mur(160, 990, 596, 14), coin(756, 1356, -100, -100), coin(24, 1172, 90, -90), mur(24, 440, 580, 14), coin(756, 24, -110, 110), bloc([[300, 740], [420, 730], [440, 770], [310, 784]])], bars: [...trait([[604, 447], [604, 134], [180, 134]]), ...trait([[180, 134], [180, 250]]), ...trait([[290, 440], [290, 380]])], forces: [turbo([634, 460, 110, 90], UP, 620)] },
  { id: 'l-ariane', name: 'Le Fil d’Ariane', theme: 'foret', diff: 5, limit: 220, size: [780, 1140], brick: true, tip: 'Un vrai labyrinthe. Au centre, les deux côtés se valent : choisis celui que ton adversaire n’a pas bouché.',
    outline: rond(24, 24, 756, 1104, 8), tee: [620, 1000, 120, 86], start: [690, 1045], hole: [690, 84], guide: [[690, 1045], [85, 1045], [85, 925], [690, 925], [690, 805], [450, 800], [450, 685], [85, 685], [85, 565], [330, 565], [330, 445], [85, 445], [85, 325], [390, 320], [390, 205], [85, 200], [85, 84], [690, 84]],
    solids: dedale(122, 120, [[8, 1, 6], [7, 0, 5], [6, 0, 3], [6, 4, 6], [5, 1, 5], [4, 0, 2], [4, 4, 6], [3, 1, 5], [2, 0, 2], [2, 4, 6], [1, 1, 6]], [[3, 4, 5]]) },
  { id: 'l-cour', name: 'La Cour en spirale', theme: 'chateau', diff: 5, limit: 220, size: [780, 780], brick: true, tip: 'Chaque coin coupé te fait tourner. Vise le milieu de l’allée et laisse les murs travailler.',
    outline: rond(24, 24, 756, 756, 8), tee: [36, 630, 74, 110], start: [73, 690], hole: [470, 470], guide: [[76, 690], [76, 76], [704, 76], [704, 704], [181, 704], [181, 181], [599, 181], [599, 599], [286, 599], [286, 286], [440, 290], [470, 470]],
    bars: trait([[129, 756], [129, 129], [651, 129], [651, 651], [234, 651], [234, 234], [546, 234], [546, 546], [339, 546], [339, 340]]),
    solids: [coin(24, 24, 80, 80), coin(756, 24, -80, 80), coin(756, 756, -80, -80), coin(129, 756, 80, -80), coin(129, 129, 80, 80), coin(651, 129, -80, 80), coin(651, 651, -80, -80), coin(234, 651, 80, -80), coin(234, 234, 80, 80)], forces: [turbo([32, 420, 90, 90], UP, 620), turbo([420, 660, 90, 90], LEFT, 560)] },
  { id: 'l-fleuve', name: 'Le Long Fleuve', theme: 'montagne', diff: 4, limit: 220, size: [780, 1320], edge: rail, tip: 'Une seule route, étroite et sinueuse. Coupe les virages au plus court, sans mordre sur l’eau.',
    outline: tube(FLEUVE, 62), tee: [66, 1176, 84, 80], start: [108, 1215], hole: [130, 168], guide: FLEUVE.filter((_, i) => i % 5 === 0 || i === FLEUVE.length - 1),
    grounds: [[640, 975, 26], [180, 720, 24], [600, 455, 24], [560, 85, 24]].map(([x, y, r]) => eau({ circle: [x, y, r] })) },
];

