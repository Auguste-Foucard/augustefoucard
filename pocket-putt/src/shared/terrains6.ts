import type { Course, Force, Ground, V } from './course.ts';
import { arc, bloc, cour, eau, pont, rond } from './terrains4.ts';

/**
 * Septième série : briques, larges rivières et grands champs de flèches. Des formes franches, un seul coup d'œil suffit pour comprendre,
 * et toujours deux façons d'y aller : le tour, sûr, ou le passage étroit.
 */
const UP: V = [0, -1], DOWN: V = [0, 1], LEFT: V = [-1, 0], RIGHT: V = [1, 0];
type R4 = [number, number, number, number];
const sable = (x: number, y: number, w: number, h: number): Ground => ({ s: 'sand', rect: [x, y, w, h] }), scotch = (x: number, y: number, w: number, h: number): Ground => ({ s: 'tape', rect: [x, y, w, h] });
const vert = (x: number, y: number, w = 34, h = w): Ground => ({ s: 'grass', rect: [x, y, w, h] });
/** Rondelle de brique au bord arrondi. */
const clou = (x: number, y: number, r = 9) => ({ x, y, r, m: 'wood' as const });
const pente = (z: R4[], dir: V, f: number): Force[] => z.map((r) => cour(r, dir, f));
/** Briques à pans coupés. */
const pan = (x: number, y: number, r: number, k = 0.42): V[] => [[x - r * k, y - r], [x + r * k, y - r], [x + r, y - r * k], [x + r, y + r * k], [x + r * k, y + r], [x - r * k, y + r], [x - r, y + r * k], [x - r, y - r * k]];

export const TERRAINS6: Course[] = [
  { id: 'deux-rives', name: 'Les Deux Rives', theme: 'jardin', diff: 4, limit: 100, brick: true, tip: 'Contourne la mare par le haut, puis redescends la berge. La brèche dans les briques t’ouvre un raccourci.',
    outline: rond(24, 24, 336, 576, 16), tee: [36, 240, 64, 76], start: [62, 290], hole: [60, 410],
    grounds: [eau({ poly: [[24, 330], [216, 330], [216, 130], [240, 104], [262, 104], [262, 196], [250, 210], [250, 290], [238, 304], [238, 362], [24, 362]] }), eau({ poly: [[24, 196], [56, 196], [70, 212], [118, 212], [134, 228], [24, 228]] })],
    solids: [bloc([[202, 236], [216, 236], [216, 330], [202, 330]], 'wood'), bloc([[104, 404], [122, 390], [140, 404], [158, 390], [176, 404], [194, 390], [212, 404], [212, 418], [104, 418]], 'wood'), bloc([[250, 404], [268, 390], [286, 404], [286, 418], [250, 418]], 'wood')], bumps: [clou(202, 318, 13)],
    forces: pente([[104, 434, 182, 92]], UP, 120) },
  { id: 'clous', name: 'La Planche à clous', theme: 'foret', diff: 3, limit: 100, brick: true, tip: 'Choisis ton couloir et faufile-toi entre les clous. En bas, une seule longue ligne droite mène aux deux trous.',
    outline: rond(20, 24, 340, 576, 8), tee: [29, 33, 68, 68], tee2: [263, 33, 68, 68], start: [63, 51], hole: [158, 58], hole2: [202, 58],
    solids: [bloc([[106, 24], [118, 24], [118, 446], ...arc(112, 446, 6, 0, 180, 6, 4).slice(1)], 'wood'), bloc([[242, 24], [254, 24], [254, 446], ...arc(248, 446, 6, 0, 180, 6, 4).slice(1)], 'wood')],
    grounds: [eau({ rect: [118, 24, 12, 416] }), eau({ rect: [230, 24, 12, 416] })],
    bumps: [[80, 124], [40, 164], [76, 204], [46, 246], [86, 290], [42, 336], [74, 384], [40, 430], [284, 126], [320, 164], [280, 204], [316, 240], [276, 292], [314, 340], [284, 388], [320, 432], [165, 424], [195, 424], [180, 576]].map(([x, y]) => clou(x, y, y === 576 ? 22 : 7)),
    forces: pente([[131, 388, 26, 78], [203, 388, 26, 78]], UP, 170) },
  { id: 'pas-japonais', name: 'Les Pas japonais', theme: 'plage', diff: 3, limit: 100, brick: true, tip: 'Le sable avale ta vitesse. Saute de carré d’herbe en carré d’herbe, ou fais une pause autour des briques.',
    outline: rond(24, 24, 336, 576, 6), tee: [126, 498, 108, 62], start: [180, 534], hole: [268, 78],
    grounds: [sable(0, 0, 360, 600), vert(110, 484, 140, 92), vert(204, 444), vert(236, 396), vert(214, 344), vert(172, 300), vert(134, 256), vert(152, 206), vert(178, 156), vert(212, 116),
      { s: 'grass', poly: pan(268, 78, 42) }, { s: 'grass', poly: pan(94, 126, 48) }, { s: 'grass', poly: pan(262, 236, 60, 0.35) }, { s: 'grass', poly: pan(98, 370, 62) }],
    solids: [bloc(pan(94, 126, 20), 'wood'), bloc(pan(262, 236, 31, 0.2), 'wood'), bloc(pan(98, 370, 32), 'wood')] },
  { id: 'versant', name: 'Le Versant', theme: 'montagne', diff: 3, limit: 95, brick: true, tip: 'Tout glisse vers la rivière. Vise à gauche de ta cible et repose-toi à l’abri des murets.',
    outline: [[36, 24], [336, 24], [336, 576], [36, 576], [24, 564], [24, 36]], tee: [36, 502, 82, 60], start: [73, 538], hole: [72, 62],
    grounds: [eau({ rect: [308, 86, 28, 440] }), sable(150, 24, 14, 84)],
    solids: [bloc([[142, 392], [156, 392], [156, 472], [142, 472]], 'wood'), bloc([[206, 268], [220, 268], [220, 348], [206, 348]], 'wood'), bloc([[262, 146], [276, 146], [276, 226], [262, 226]], 'wood')],
    forces: pente([[164, 24, 144, 84], [24, 108, 284, 38], [24, 146, 186, 80], [276, 146, 32, 80], [24, 226, 284, 42], [24, 268, 130, 80], [220, 268, 88, 80], [24, 348, 284, 44], [24, 392, 66, 80], [156, 392, 152, 80], [24, 472, 284, 26], [126, 498, 182, 78]], RIGHT, 84) },
  { id: 'antichambre', name: 'L’Antichambre', theme: 'chateau', diff: 4, limit: 110, brick: true, edge: 'wood', tip: 'File par le petit couloir, tourne en haut, puis redescends dans la grande salle. Le scotch des bords ne pardonne pas.',
    outline: rond(24, 24, 336, 576, 4), tee: [42, 480, 54, 86], start: [68, 540], hole: [230, 486],
    solids: [bloc([[106, 96], [246, 96], [246, 110], [120, 110], [120, 576], [106, 576]], 'wood'), bloc([[24, 340], [62, 340], [62, 410], [24, 410]], 'wood'), bloc([[188, 340], [336, 340], [336, 410], [188, 410]], 'wood'), bloc([[218, 456], [242, 456], [242, 468], [218, 468]], 'wood')],
    grounds: [scotch(24, 24, 312, 10), scotch(24, 34, 10, 306), scotch(326, 34, 10, 66), scotch(96, 110, 10, 230), scotch(106, 86, 140, 10), scotch(24, 410, 10, 166)] },
  { id: 'diamant', name: 'Le Diamant', theme: 'desert', diff: 1, limit: 90, brick: true, tip: 'Remonte le couloir, puis entre dans le diamant. Un rebond sur une facette t’amène droit au trou.',
    outline: [[24, 24], [122, 24], [156, 74], [178, 74], [236, 24], [262, 24], [336, 106], [336, 214], [252, 306], [234, 306], [178, 246], [156, 246], [122, 290], [122, 576], [24, 576]], tee: [34, 498, 78, 66], start: [73, 542], hole: [250, 58],
    solids: [bloc([[244, 132], [272, 162], [244, 192], [216, 162]], 'wood')], grounds: [sable(24, 414, 40, 14), sable(82, 388, 40, 14)],
    forces: [...pente([[24, 440, 98, 50], [24, 330, 98, 50]], UP, 150), ...pente([[122, 90, 36, 140]], DOWN, 100)] },
  { id: 'balancier', name: 'Double Pente', theme: 'foret', diff: 4, limit: 100, brick: true, tip: 'En bas, tout file à droite. En haut, tout repart à gauche. Change de camp au bon moment.',
    outline: rond(24, 24, 336, 576, 14), tee: [36, 504, 82, 60], start: [74, 538], hole: [292, 62],
    grounds: [eau({ rect: [310, 336, 26, 170] }), eau({ rect: [24, 96, 26, 170] })],
    solids: [bloc([[150, 390], [164, 390], [164, 476], [150, 476]], 'wood'), bloc([[196, 126], [210, 126], [210, 212], [196, 212]], 'wood'), bloc([[24, 294], [120, 294], [120, 308], [24, 308]], 'wood'), bloc([[240, 294], [336, 294], [336, 308], [240, 308]], 'wood')],
    forces: [...pente([[24, 336, 286, 54], [24, 390, 76, 86], [164, 390, 146, 86], [24, 476, 286, 26], [128, 502, 182, 74]], RIGHT, 84), ...pente([[50, 212, 286, 54], [262, 126, 74, 86], [50, 126, 146, 86], [50, 96, 286, 30], [50, 24, 182, 72]], LEFT, 84)] },
  { id: 'g-delta', name: 'Le Grand Delta', theme: 'jardin', diff: 4, limit: 150, brick: true, size: [720, 1080], edge: 'wood', tip: 'Le fleuve coupe le terrain en deux. Longe les berges, ou tente la passerelle entre les briques.',
    outline: rond(24, 24, 696, 1056, 40), tee: [80, 930, 150, 60], start: [155, 965], hole: [150, 150], guide: [[155, 965], [420, 960], [600, 820], [590, 560], [590, 300], [420, 130], [150, 150]],
    grounds: [eau({ poly: [[24, 840], [90, 800], [300, 800], [340, 840], [440, 840], [480, 800], [480, 420], [440, 380], [440, 250], [400, 220], [360, 250], [360, 380], [300, 440], [24, 440]] }), eau({ poly: [[24, 250], [180, 250], [220, 290], [220, 360], [24, 360]] }), pont(150, 440, 70, 360)],
    solids: [bloc([[110, 560], [150, 560], [150, 680], [110, 680]], 'wood'), bloc([[220, 560], [260, 560], [260, 680], [220, 680]], 'wood'), bloc(pan(590, 690, 46), 'wood'), bloc([[500, 380], [518, 360], [536, 380], [554, 360], [572, 380], [590, 360], [608, 380], [608, 400], [500, 400]], 'wood'), bloc(pan(300, 130, 30), 'wood')],
    bumps: [clou(420, 960, 14), clou(480, 900, 14), clou(240, 210, 12), clou(480, 190, 14)],
    forces: [...pente([[490, 440, 196, 130]], UP, 130), ...pente([[320, 40, 130, 60]], LEFT, 120)] },
];
