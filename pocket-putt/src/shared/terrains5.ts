import type { Course, Ground, V } from './course.ts';
import { arc, bloc, boing, cour, curve, eau, flux, murs, oval, pont, rond, saut, tube, turbo, vortex } from './terrains4.ts';

/**
 * Grands terrains : cinq à six tirs en moyenne. La caméra suit la balle, le terrain dépasse l'écran.
 * Chaque section apporte un choix ou une sensation : un détour sûr contre un raccourci, une glissade, une passe étroite où l'on peut bousculer l'autre.
 */
const UP: V = [0, -1], DOWN: V = [0, 1], RIGHT: V = [1, 0];
const rail = 'rail' as const, rond2 = (x: number, y: number, r: number): Ground => ({ s: 'grass', circle: [x, y, r] });

/* La grande spirale : rayon qui diminue régulièrement. */
const spire = (cx: number, cy: number, r0: number, r1: number, a0: number, a1: number, n: number): V[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = ((a0 + (a1 - a0) * t) * Math.PI) / 180, r = r0 + (r1 - r0) * t; return [Math.round((cx + r * Math.cos(a)) * 10) / 10, Math.round((cy + r * Math.sin(a)) * 10) / 10]; });
const SERPENT = curve([[110, 1010], [110, 880], [230, 790], [440, 800], [590, 700], [560, 540], [380, 490], [180, 470], [110, 330], [200, 190], [400, 170], [590, 110]], 6);
const BOBSLEIGH = curve([[120, 100], [330, 110], [560, 130], [610, 260], [470, 350], [240, 360], [110, 470], [190, 600], [420, 620], [600, 710], [590, 860], [430, 950], [230, 960]], 6);

export const TERRAINS5: Course[] = [
  { id: 'g-labyrinthe', name: 'Le Grand Labyrinthe', theme: 'jardin', diff: 3, limit: 150, size: [720, 900], edge: rail, tip: 'À gauche, une porte dérobée raccourcit le chemin. À droite, les accélérateurs t’emmènent jusqu’en haut.',
    outline: rond(24, 24, 696, 876, 44), tee: [290, 790, 140, 50], start: [360, 815], hole: [360, 372], guide: [[360, 815], [630, 800], [630, 100], [360, 95], [360, 230], [215, 260], [215, 660], [360, 660], [360, 372]],
    bars: [...murs([[290, 166], [202, 166], ...arc(188, 196, 30, -90, -180).slice(1), [158, 330]]), ...murs([[158, 440], [158, 704], ...arc(188, 704, 30, 180, 90).slice(1), [532, 734], ...arc(532, 704, 30, 90, 0).slice(1), [562, 196], ...arc(532, 196, 30, 0, -90).slice(1), [430, 166]]),
      ...murs([[300, 600], [272, 600], [272, 330], ...arc(302, 330, 30, 180, 270).slice(1), [418, 300], ...arc(418, 330, 30, -90, 0).slice(1), [448, 600], [420, 600]]), { a: [158, 500], b: [205, 500], r: 5, m: rail }],
    forces: [turbo([584, 600, 92, 90], UP, 700), turbo([584, 330, 92, 90], UP, 600)], bumps: [boing(92, 250, 16), boing(505, 450, 16)] },
  { id: 'g-spirale', name: 'La Grande Spirale', theme: 'plage', diff: 3, limit: 150, size: [780, 780], edge: rail, tip: 'Le courant de la coquille fait tourner ta balle. Plus tu serres le mur, plus tu vas loin.',
    outline: oval(390, 390, 366, 366, 48), tee: [660, 330, 74, 84], start: [696, 400], hole: [390, 396], guide: [...spire(390, 390, 310, 50, 5, -700, 30)],
    bars: [...murs(spire(390, 390, 258, 72, 10, -650, 66)), { a: [644, 435], b: [752, 440], r: 5, m: rail }],
    forces: [...flux(spire(390, 390, 310, 250, -25, -215, 17), 36, 250), ...flux(spire(390, 390, 232, 180, -260, -430, 15), 32, 210)] },
  { id: 'g-nationale', name: 'La Nationale', theme: 'desert', diff: 2, limit: 140, size: [720, 1080], edge: rail, tip: 'Trois longues lignes droites. Enchaîne les accélérateurs et prends les virages contre le mur.',
    outline: rond(24, 24, 696, 1056, 100), tee: [70, 940, 120, 50], start: [130, 975], hole: [585, 950], guide: [[130, 975], [130, 140], [355, 120], [360, 940], [585, 960]],
    bars: [], solids: [bloc([[228, 1056], [228, 262], ...arc(243, 262, 15, 180, 360).slice(1), [258, 1056]]), bloc([[462, 24], [462, 820], ...arc(477, 820, 15, 180, 0).slice(1), [492, 24]])],
    forces: [turbo([40, 760, 172, 60], UP, 700), turbo([40, 480, 172, 60], UP, 700), turbo([274, 330, 172, 60], DOWN, 700), turbo([274, 600, 172, 60], DOWN, 600), turbo([508, 700, 172, 60], UP, 420)],
    bumps: [boing(126, 360, 18), boing(320, 480, 16), boing(402, 740, 16)], grounds: [{ s: 'sand', rect: [508, 300, 172, 200] }] },
  { id: 'g-archipel', name: 'Les Mille Ponts', theme: 'iles', diff: 4, limit: 150, size: [720, 1080], edge: rail, tip: 'De pont en pont, c’est sûr. Tout droit au-dessus de l’eau, c’est l’affaire de la catapulte ou d’Incoulable.',
    outline: rond(24, 24, 696, 1056, 60), tee: [300, 930, 120, 50], start: [360, 960], hole: [360, 145], guide: [[360, 960], [160, 800], [160, 540], [160, 260], [360, 145]],
    grounds: [eau({ rect: [0, 0, 720, 1080] }), pont(100, 610, 120, 130), pont(500, 610, 120, 130), pont(230, 480, 90, 110), pont(400, 480, 90, 110), pont(500, 340, 120, 130), pont(100, 320, 120, 150), pont(220, 150, 100, 110), pont(400, 150, 100, 110), pont(180, 830, 120, 110), pont(420, 830, 120, 110),
      rond2(360, 935, 112), rond2(160, 800, 134), rond2(560, 800, 134), rond2(160, 535, 126), rond2(560, 535, 126), rond2(360, 535, 96), rond2(560, 270, 124), rond2(160, 240, 124), rond2(360, 160, 122)],
    pads: [saut([160, 752], [360, 535], 20)], bumps: [boing(560, 800, 18), boing(560, 270, 17)] },
  { id: 'g-serpent', name: 'Le Grand Serpent', theme: 'foret', diff: 3, limit: 150, size: [720, 1080], edge: rail, tip: 'Les virages te portent si tu les prends de l’extérieur. Un tir trop sage s’arrête au milieu.',
    outline: tube(SERPENT, 78), tee: [66, 960, 88, 70], start: [110, 1005], hole: [600, 108], guide: SERPENT.filter((_, i) => i % 4 === 0 || i === SERPENT.length - 1),
    forces: [...flux(SERPENT.slice(7, 19), 34, 170), ...flux(SERPENT.slice(28, 40), 34, 170), ...flux(SERPENT.slice(48, 58), 34, 150)], bumps: [boing(560, 660, 15), boing(170, 330, 15)] },
  { id: 'g-bobsleigh', name: 'La Piste Olympique', theme: 'neige', diff: 3, limit: 150, size: [720, 1080], edge: rail, tip: 'Virages relevés et ligne de glace : garde de la vitesse, la paroi tourne pour toi.',
    outline: tube(BOBSLEIGH, 76), tee: [86, 60, 80, 84], start: [120, 102], hole: [212, 962], guide: BOBSLEIGH.filter((_, i) => i % 4 === 0 || i === BOBSLEIGH.length - 1),
    grounds: [{ s: 'ice', poly: tube(BOBSLEIGH.slice(4, 14), 40) }, { s: 'ice', poly: tube(BOBSLEIGH.slice(38, 50), 40) }], forces: [...flux(BOBSLEIGH.slice(14, 24), 40, 190), ...flux(BOBSLEIGH.slice(28, 38), 40, 190), ...flux(BOBSLEIGH.slice(54, 66), 40, 170)] },
  { id: 'g-flipper', name: 'Le Flipper Géant', theme: 'usine', diff: 2, limit: 130, size: [720, 1020], edge: rail, tip: 'Trois étages de bumpers. Un angle bien choisi vaut mieux qu’un tir en force.',
    outline: [...arc(360, 300, 336, -180, 0, 276), [696, 860], [560, 996], [160, 996], [24, 860]], tee: [270, 915, 180, 50], start: [360, 940], hole: [360, 105], guide: [[360, 940], [360, 730], [130, 600], [360, 440], [590, 330], [360, 105]],
    bars: [...murs([[24, 700], [130, 740], [230, 800]]), ...murs([[696, 700], [590, 740], [490, 800]]), ...murs([[190, 545], [360, 620], [530, 545]]), ...murs([[24, 400], [100, 392], [174, 229]]), ...murs(arc(360, 190, 190, 12, 168, 150)), ...murs(arc(360, 262, 250, 185, 215)), ...murs(arc(360, 262, 250, -35, -5))],
    bumps: [boing(360, 740, 22), boing(170, 640, 18), boing(550, 640, 18), boing(120, 500, 20), boing(610, 480, 20), boing(300, 470, 19), boing(420, 470, 19), boing(250, 175, 15), boing(470, 175, 15), boing(360, 395, 18)],
    forces: [turbo([614, 330, 66, 80], UP, 620)] },
  { id: 'g-citadelle', name: 'La Citadelle', theme: 'chateau', diff: 4, limit: 160, size: [780, 1020], edge: 'stone', tip: 'Par la grande porte, tu longes les douves. Par le flanc, c’est plus long mais au sec.',
    outline: rond(24, 24, 756, 996, 40), tee: [320, 916, 140, 50], start: [390, 945], hole: [390, 335], guide: [[390, 945], [130, 880], [390, 780], [390, 530], [270, 400], [270, 230], [390, 215], [390, 335]],
    grounds: [eau({ rect: [120, 640, 540, 110] }), eau({ rect: [120, 640, 66, 180] }), eau({ rect: [594, 640, 66, 180] }), pont(346, 640, 88, 110)],
    solids: [bloc([[120, 570], [290, 570], [290, 620], [120, 620]], 'stone'), bloc([[490, 570], [660, 570], [660, 620], [490, 620]], 'stone'), bloc(oval(120, 595, 44, 44, 14), 'stone'), bloc(oval(660, 595, 44, 44, 14), 'stone'), bloc([[120, 120], [180, 120], [180, 330], [120, 330]], 'stone'), bloc([[600, 120], [660, 120], [660, 570], [600, 570]], 'stone'), bloc([[120, 430], [180, 430], [180, 570], [120, 570]], 'stone'), bloc([[120, 120], [660, 120], [660, 160], [120, 160]], 'stone')],
    bars: [...murs(arc(390, 335, 92, -38, 218), 'stone', 7), { a: [482, 335], b: [600, 335], r: 7, m: 'stone' }, { a: [210, 872], b: [570, 872], r: 7, m: 'stone' }], bumps: [boing(240, 515, 16), boing(530, 440, 16)], forces: [turbo([40, 600, 60, 100], UP, 640), cour([194, 335, 76, 90], RIGHT, 130)] },
  { id: 'g-canyon', name: 'Le Grand Canyon', theme: 'montagne', diff: 4, limit: 150, size: [660, 1080], edge: 'stone', tip: 'Les corniches sont étroites : une onde de Répulsion y vaut de l’or. Le vent pousse toujours vers le large.',
    outline: [[24, 80], [80, 24], [580, 24], [636, 80], [636, 330], [560, 400], [560, 520], [636, 600], [636, 1000], [580, 1056], [80, 1056], [24, 1000], [24, 760], [100, 690], [100, 560], [24, 480]], tee: [420, 960, 150, 50], start: [500, 985], hole: [130, 120], guide: [[500, 985], [560, 720], [330, 620], [160, 620], [130, 420], [330, 320], [540, 240], [330, 110], [130, 120]],
    grounds: [eau({ poly: [[24, 800], [430, 800], [470, 760], [470, 700], [200, 700], [100, 700], [24, 760]] }), eau({ poly: [[240, 540], [560, 540], [560, 400], [240, 400]] }), eau({ poly: [[24, 200], [420, 200], [420, 250], [24, 250]] })],
    solids: [bloc([[230, 880], [330, 860], [350, 930], [250, 950]], 'stone')], bumps: [boing(400, 325, 17)], forces: [cour([110, 400, 120, 150], UP, 120), cour([430, 180, 150, 90], UP, 110)], pads: [saut([300, 620], [330, 330], 20)] },
  { id: 'g-caldeira', name: 'La Caldeira', theme: 'volcan', diff: 4, limit: 150, size: [780, 960], edge: rail, tip: 'L’anneau tourne autour du cratère. Quitte-le au bon moment, ou laisse-toi porter pour un tour.',
    outline: [...arc(390, 390, 366, -180, 0), [756, 830], ...arc(650, 830, 106, 0, 90), ...arc(130, 830, 106, 90, 180)], tee: [80, 820, 130, 60], start: [140, 860], hole: [390, 390], guide: [[140, 860], [390, 850], [640, 760], [690, 390], [390, 90], [90, 390], [230, 400], [390, 390]],
    grounds: [eau({ poly: [...arc(390, 390, 205, 200, 520, 205, 26), ...arc(390, 390, 118, 520, 200, 118, 22)] })],
    bars: [...murs(arc(390, 390, 250, 200, 520)), ...murs([[155, 476], [90, 505], [24, 520]])], solids: [bloc([[250, 700], [390, 680], [530, 700], [390, 760]])], bumps: [boing(390, 250 + 215, 14)], forces: [...vortex(390, 390, 266, 350, -1, 165, 0, 14, -160, 60)] },
];
