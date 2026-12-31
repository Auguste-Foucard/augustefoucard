import type { Bar, Course, Ground, Portal, Solid, V } from './course.ts';
import { arc, bloc, boing, cour, curve, eau, flux, murs, pont, rond, tube, turbo } from './terrains4.ts';

/**
 * Neuvième série : vingt-cinq terrains, chacun avec sa propre façon de jouer. Huit rapides, douze intermédiaires, cinq grands.
 * Tous tiennent dans l'écran à taille réelle. Partout, un chemin sûr ; souvent, une ligne plus courte à oser.
 */
const UP: V = [0, -1], DOWN: V = [0, 1], LEFT: V = [-1, 0], RIGHT: V = [1, 0];
const rail = 'rail' as const;
const mur = (x: number, y: number, w: number, h: number, m?: Solid['m']): Solid => ({ p: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], ...(m ? { m } : {}) });
/** Coin coupé : triangle rectangle posé dans l'angle (x, y), qui renvoie la balle à angle droit. */
const coin = (x: number, y: number, dx: number, dy: number): Solid => ({ p: [[x, y], [x + dx, y], [x, y + dy]] });
const sol = (s: Ground['s'], x: number, y: number, w: number, h: number): Ground => ({ s, rect: [x, y, w, h] });
const trait = (p: V[], r = 6): Bar[] => p.slice(1).map((b, i) => ({ a: p[i], b, r }));
/** Passage : la balle ressort en `b` avec la vitesse et la direction qu'elle avait en `a`. */
const passage = (a: V, b: V, r = 20): Portal => ({ a, b, r });
const pierres = (l: [number, number, number][]) => l.map(([x, y, r]) => ({ x, y, r, m: 'stone' as const }));

const PERIPLE = curve([[80, 810], [80, 640], [200, 555], [380, 610], [460, 500], [380, 395], [180, 420], [80, 300], [180, 195], [360, 260], [458, 150], [330, 72], [150, 76]], 6);

export const TERRAINS8: Course[] = [
  /* ——— Rapides ——— */
  { id: 'carambole', name: 'La Carambole', theme: 'jardin', diff: 1, limit: 60, tip: 'Le mur te cache le trou, pas la bande de droite. Un seul rebond suffit.',
    outline: rond(22, 40, 338, 580, 18), tee: [44, 490, 110, 60], start: [90, 530], hole: [82, 112], solids: [mur(22, 330, 200, 18)] },
  { id: 'propulseur', name: 'Le Propulseur', theme: 'usine', diff: 1, limit: 60, size: [360, 780], tip: 'La plaque double ton élan. Frappe doucement : elle fait le reste.',
    outline: rond(24, 24, 336, 756, 50), tee: [110, 664, 140, 56], start: [180, 696], hole: [180, 150],
    grounds: [sol('sand', 24, 430, 106, 150), sol('sand', 230, 430, 106, 150)], forces: [turbo([140, 450, 80, 110], UP, 640)], bars: murs(arc(180, 150, 62, 200, 340)), bumps: [boing(92, 300, 16), boing(268, 300, 16)] },
  { id: 'passe-muraille', name: 'Le Passe-Muraille', theme: 'chateau', diff: 2, limit: 60, brick: true, tip: 'Le grand passage est facile mais mène au fond. Le petit te pose devant le trou.',
    outline: rond(22, 40, 338, 580, 10), tee: [110, 500, 140, 54], start: [180, 530], hole: [250, 100], solids: [mur(22, 306, 316, 20), mur(150, 150, 20, 156)],
    portals: [passage([84, 372], [84, 262], 24), passage([276, 372], [250, 262], 14)], bumps: [boing(222, 420, 15)] },
  { id: 'pierrier', name: 'Le Pierrier', theme: 'montagne', diff: 2, limit: 60, edge: 'stone', tip: 'La pierre amortit. Cherche la ligne libre entre les rochers plutôt que la force.',
    outline: rond(22, 40, 338, 580, 40), tee: [110, 505, 140, 50], start: [180, 535], hole: [180, 100], bumps: pierres([[180, 400, 24], [92, 350, 20], [268, 345, 20], [136, 262, 19], [226, 256, 22], [70, 200, 18], [180, 172, 17], [292, 190, 18]]) },
  { id: 'coup-de-frein', name: 'Le Coup de frein', theme: 'desert', diff: 2, limit: 60, tip: 'Une île d’herbe au milieu du sable. Trop fort ou trop court, tu restes ensablé.',
    outline: rond(22, 40, 338, 580, 60), tee: [110, 500, 140, 54], start: [180, 530], hole: [180, 176], grounds: [{ s: 'sand', circle: [180, 176, 122] }, { s: 'grass', circle: [180, 176, 58] }], solids: [bloc([[138, 372], [222, 372], [204, 404], [156, 404]], 'stone')] },
  { id: 'palet', name: 'Le Palet', theme: 'neige', diff: 1, limit: 60, tip: 'Sur la glace, rien ne ralentit. Le fer à cheval rattrape les tirs trop longs.',
    outline: rond(22, 40, 338, 580, 40), tee: [110, 500, 140, 54], start: [180, 530], hole: [226, 120], grounds: [sol('ice', 22, 190, 316, 240)], bars: murs(arc(226, 120, 44, 170, 370)), bumps: pierres([[120, 330, 18], [250, 280, 18]]) },
  { id: 'trois-coups', name: 'Les Trois Coups', theme: 'usine', diff: 1, limit: 60, tip: 'Trois ressorts, un goulot. Choisis celui qui t’envoie dedans.',
    outline: rond(22, 40, 338, 580, 26), tee: [110, 505, 140, 50], start: [180, 532], hole: [180, 92], bars: murs([[22, 236], [128, 166], [128, 120]]).concat(murs([[338, 236], [232, 166], [232, 120]])), bumps: [boing(100, 360, 19), boing(260, 360, 19), boing(180, 286, 19)] },
  { id: 'reculons', name: 'À Reculons', theme: 'foret', diff: 2, limit: 60, tip: 'Le trou est dans ton dos. Tire vers le haut : la paroi de caoutchouc te renvoie.',
    outline: rond(22, 40, 338, 580, 12), tee: [120, 330, 120, 44], start: [180, 350], hole: [180, 520], bars: [...murs(arc(180, 352, 104, 18, 162), rail, 6)], solids: [mur(52, 38, 256, 20, 'rubber'), bloc([[20, 550], [120, 582], [20, 582]]), bloc([[340, 550], [340, 582], [240, 582]])] },

  /* ——— Intermédiaires ——— */
  { id: 'double-fond', name: 'Le Double Fond', theme: 'foret', diff: 3, limit: 100, size: [420, 720], brick: true, tip: 'Trois chambres sans porte. Les grands passages montent d’un étage, le petit en saute un.',
    outline: rond(24, 24, 396, 696, 10), tee: [140, 620, 140, 50], start: [210, 646], hole: [84, 84], solids: [mur(24, 456, 372, 18), mur(24, 236, 372, 18), mur(160, 330, 100, 18), mur(180, 24, 18, 130)],
    portals: [passage([76, 520], [336, 418], 21), passage([344, 520], [84, 418], 21), passage([210, 506], [330, 186], 13), passage([210, 288], [290, 196], 20)], bumps: [boing(170, 556, 13), boing(250, 556, 13)] },
  { id: 'enclume', name: 'L’Enclume', theme: 'montagne', diff: 3, limit: 100, size: [420, 780], edge: 'stone', tip: 'Tout est en pierre : les rebonds meurent vite. Pose-toi bien à chaque virage.',
    outline: rond(24, 24, 396, 756, 26), tee: [44, 660, 120, 66], start: [90, 696], hole: [84, 90],
    solids: [mur(24, 540, 244, 26, 'stone'), mur(152, 360, 244, 26, 'stone'), mur(24, 180, 244, 26, 'stone'), bloc([[170, 90], [250, 90], [232, 116], [240, 150], [180, 150], [188, 116]], 'stone')], bumps: pierres([[300, 650, 20], [180, 454, 18], [250, 276, 18]]) },
  { id: 'glaciere', name: 'La Glacière', theme: 'neige', diff: 3, limit: 100, size: [420, 780], tip: 'Un long couloir gelé. Les coins coupés te font tourner si tu arrives bien au milieu.',
    outline: [[24, 756], [24, 330], [256, 330], [256, 24], [396, 24], [396, 470], [164, 470], [164, 756]], tee: [42, 670, 104, 64], start: [94, 706], hole: [352, 84],
    grounds: [sol('ice', 24, 330, 372, 140), sol('snow', 256, 170, 140, 70)], solids: [coin(24, 330, 96, 96), coin(396, 470, -96, -96), mur(316, 246, 80, 16)] },
  { id: 'tapis-roulants', name: 'Les Tapis Roulants', theme: 'usine', diff: 3, limit: 100, size: [360, 780], tip: 'Un tapis à gauche, un tapis à droite. Vise à côté du trou, pas dessus.',
    outline: rond(24, 24, 336, 756, 16), tee: [110, 676, 140, 50], start: [180, 704], hole: [180, 86], forces: [cour([24, 540, 312, 76], RIGHT, 120, 'belt'), cour([24, 360, 312, 76], LEFT, 120, 'belt'), cour([24, 180, 312, 76], RIGHT, 120, 'belt')], solids: [mur(130, 480, 206, 14), mur(24, 300, 206, 14), mur(140, 130, 80, 12)] },
  { id: 'pont-du-diable', name: 'Le Pont du Diable', theme: 'volcan', diff: 4, limit: 100, size: [420, 780], tip: 'Deux planches au-dessus de la lave, ou le long détour par la corniche.',
    outline: rond(24, 24, 396, 756, 30), tee: [190, 672, 160, 54], start: [270, 700], hole: [270, 92], grounds: [eau({ rect: [116, 180, 280, 420] }), sol('sand', 24, 330, 92, 70), pont(249, 170, 42, 440)], solids: [mur(24, 610, 40, 16, 'stone')], bumps: [boing(170, 120, 14)] },
  { id: 'trois-anneaux', name: 'Les Trois Anneaux', theme: 'plage', diff: 4, limit: 100, size: [444, 720], tip: 'Glace, sable, herbe. Fais le tour jusqu’à la grande ouverture, ou file par la fente du bas.',
    outline: rond(24, 24, 420, 690, 70), tee: [152, 612, 140, 48], start: [222, 640], hole: [222, 250], grounds: [{ s: 'ice', circle: [222, 250, 186] }, { s: 'sand', circle: [222, 250, 128] }, { s: 'grass', circle: [222, 250, 72] }],
    bars: [...murs(arc(222, 250, 136, 99, 236)), ...murs(arc(222, 250, 136, -56, 81)), ...murs(arc(222, 250, 70, 20, 160))] },
  { id: 'accordeon', name: 'L’Accordéon', theme: 'jardin', diff: 3, limit: 100, size: [360, 840], tip: 'Des plis en caoutchouc : chaque rebond te relance. Un tir bien réglé en traverse trois.',
    outline: rond(24, 24, 336, 816, 20), tee: [44, 726, 130, 60], start: [90, 760], hole: [84, 84], bars: ([[[24, 650], [222, 610]], [[336, 510], [138, 470]], [[24, 370], [222, 330]], [[336, 230], [138, 190]]] as V[][]).map(([a, b]) => ({ a, b, r: 7, m: 'rubber' as const })) },
  { id: 'lune-dargent', name: 'Le Flipper d’Argent', theme: 'usine', diff: 3, limit: 100, size: [420, 840], edge: rail, tip: 'Lance par le couloir de droite. La table penche : tout redescend vers les deux battes.',
    outline: [...arc(210, 210, 186, -180, 0), [396, 816], [24, 816]], tee: [340, 716, 48, 84], start: [363, 768], hole: [176, 716],
    solids: [mur(320, 250, 12, 566, rail)], bars: [...murs([[24, 610], [116, 690]]), ...murs([[320, 610], [236, 690]])], bumps: [boing(110, 260, 19), boing(236, 250, 19), boing(172, 350, 19), boing(80, 440, 15), boing(266, 440, 15)], forces: [turbo([332, 440, 64, 120], UP, 520), cour([24, 200, 296, 390], DOWN, 105)] },
  { id: 'rebond-dor', name: 'Le Rebond d’Or', theme: 'chateau', diff: 3, limit: 100, size: [480, 720], brick: true, tip: 'Monte droit et fort : les pans coupés te font faire le tour du donjon.',
    outline: rond(24, 24, 456, 696, 6), tee: [40, 590, 104, 84], start: [92, 640], hole: [230, 628], solids: [mur(160, 160, 160, 400), mur(160, 560, 14, 136), coin(24, 24, 118, 118), coin(456, 24, -118, 118), coin(456, 696, -118, -118)], forces: [turbo([190, 44, 100, 96], RIGHT, 520)] },
  { id: 'crevasses', name: 'Les Crevasses', theme: 'neige', diff: 4, limit: 100, size: [420, 780], tip: 'Deux crevasses, quatre ponts. Les étroits sont droit devant, les larges font zigzaguer.',
    outline: rond(24, 24, 396, 756, 34), tee: [140, 672, 140, 54], start: [210, 700], hole: [180, 88], grounds: [eau({ poly: [[24, 510], [396, 450], [396, 530], [24, 590]] }), eau({ poly: [[24, 230], [396, 290], [396, 370], [24, 310]] }), pont(36, 490, 104, 110), pont(220, 460, 50, 106), pont(280, 264, 104, 110), pont(146, 240, 50, 106)], bumps: pierres([[330, 610, 18], [90, 400, 18]]) },
  { id: 'trois-allees', name: 'Les Trois Allées', theme: 'desert', diff: 3, limit: 100, size: [480, 720], edge: 'stone', tip: 'Le sable sans danger, les buissons au milieu, ou la rampe à droite qui finit au bord de l’eau.',
    outline: rond(24, 24, 456, 696, 30), tee: [170, 612, 140, 56], start: [240, 642], hole: [96, 88], solids: [mur(158, 180, 16, 340, 'stone'), mur(306, 180, 16, 340, 'stone'), mur(24, 180, 40, 16, 'stone')], grounds: [sol('sand', 24, 260, 134, 200), eau({ rect: [322, 24, 134, 70] }), sol('sand', 200, 40, 50, 110)], forces: [turbo([340, 380, 98, 100], UP, 440)], bumps: pierres([[214, 430, 17], [268, 350, 17], [214, 270, 17]]) },
  { id: 'aiguillage', name: 'L’Aiguillage', theme: 'usine', diff: 4, limit: 100, size: [480, 780], tip: 'Chaque voie accélère et traverse le mur sans perdre d’élan. À toi de choisir où tu ressors.',
    outline: rond(24, 24, 456, 756, 16), tee: [170, 676, 140, 52], start: [240, 704], hole: [240, 96], solids: [mur(24, 396, 432, 18), mur(110, 210, 260, 16)], portals: [passage([84, 450], [396, 356], 22), passage([240, 450], [84, 356], 22), passage([396, 450], [330, 170], 14)], forces: [turbo([50, 500, 68, 90], UP, 520), turbo([206, 500, 68, 90], UP, 520)], bumps: [boing(240, 300, 18), boing(150, 130, 14), boing(340, 90, 14)] },

  /* ——— Grands ——— */
  { id: 'grande-vis', name: 'La Grande Vis', theme: 'chateau', diff: 5, limit: 220, size: [540, 900], brick: true, tip: 'Dix couloirs jusqu’au cœur. Le petit passage du troisième virage en saute deux, si tu l’attrapes.',
    outline: rond(24, 24, 516, 874, 6), tee: [35, 750, 56, 106], start: [65, 810], hole: [311, 670], bars: trait([[106, 874], [106, 106], [434, 106], [434, 792], [188, 792], [188, 188], [352, 188], [352, 710], [270, 710], [270, 270]]),
    solids: [coin(24, 24, 72, 72), coin(516, 24, -72, 72), coin(106, 874, 72, -72), coin(106, 106, 72, 72), coin(434, 792, -72, -72), coin(188, 188, 70, 70)], portals: [passage([494, 852], [147, 640], 13)], forces: [turbo([446, 330, 58, 90], DOWN, 420), turbo([364, 330, 58, 90], DOWN, 380)] },
  { id: 'cent-lacets', name: 'Les Cent Lacets', theme: 'montagne', diff: 4, limit: 200, size: [540, 900], tip: 'Six lacets en pente douce : glace, sable, élan. L’eau garde les virages trop larges.',
    outline: rond(24, 24, 516, 874, 20), tee: [44, 786, 110, 62], start: [90, 820], hole: [78, 78], bars: trait([[24, 752], [424, 700]], 7).concat(trait([[516, 610], [116, 558]], 7), trait([[24, 468], [424, 416]], 7), trait([[516, 326], [116, 274]], 7), trait([[24, 184], [424, 132]], 7)),
    grounds: [{ s: 'ice', poly: [[200, 590], [430, 620], [430, 690], [200, 720]] }, { s: 'sand', poly: [[190, 460], [330, 440], [330, 575], [190, 555]] }, eau({ circle: [496, 660, 26] }), eau({ circle: [44, 516, 26] }), eau({ circle: [496, 376, 26] }), eau({ circle: [44, 232, 26] })], forces: [turbo([220, 320, 100, 90], LEFT, 420)] },
  { id: 'palais-miroirs', name: 'Le Palais des Passages', theme: 'chateau', diff: 5, limit: 220, size: [540, 900], brick: true, tip: 'Six salles closes. Les grands passages visitent tout, le petit saute une salle.',
    outline: rond(24, 24, 516, 874, 6), tee: [44, 780, 120, 70], start: [90, 820], hole: [466, 74], solids: [mur(262, 24, 16, 850), mur(24, 582, 492, 16), mur(24, 299, 492, 16), mur(110, 700, 80, 16), mur(350, 700, 80, 16), mur(110, 440, 80, 16), mur(350, 440, 80, 16), mur(110, 150, 16, 90), mur(400, 24, 16, 170)],
    portals: [passage([216, 640], [330, 820], 20), passage([56, 632], [330, 540], 13), passage([470, 640], [470, 540], 20), passage([322, 356], [216, 540], 20), passage([62, 356], [62, 256], 20), passage([216, 72], [322, 256], 20)], bumps: [boing(120, 645, 13)] },
  { id: 'temple', name: 'Le Temple englouti', theme: 'plage', diff: 5, limit: 220, size: [540, 900], edge: 'stone', tip: 'Deux canaux, deux portes, un sanctuaire ouvert par derrière. Les petits ponts gagnent un tir.',
    outline: rond(24, 24, 516, 874, 24), tee: [380, 790, 110, 60], start: [440, 822], hole: [270, 110], grounds: [eau({ rect: [24, 690, 492, 62] }), eau({ rect: [24, 410, 492, 62] }), pont(50, 680, 84, 82), pont(400, 680, 36, 82), pont(410, 400, 84, 82), pont(104, 400, 36, 82)],
    solids: [mur(24, 566, 330, 22, 'stone'), mur(440, 566, 76, 22, 'stone'), mur(24, 290, 60, 22, 'stone'), mur(170, 290, 346, 22, 'stone'), bloc([[230, 790], [300, 790], [300, 840], [230, 840]], 'stone')], bars: murs(arc(270, 110, 58, -20, 200), 'stone', 7), bumps: pierres([[250, 636, 17], [270, 520, 17], [250, 352, 15], [420, 200, 20], [130, 200, 20]]) },
  { id: 'periple', name: 'Le Grand Périple', theme: 'plage', diff: 4, limit: 220, size: [540, 900], edge: rail, tip: 'Une seule piste, tous les sols. Garde ton élan sur la glace, il te portera sur le sable.',
    outline: tube(PERIPLE, 44), tee: [52, 756, 56, 62], start: [80, 796], hole: [136, 76],
    grounds: [{ s: 'sand', poly: tube(PERIPLE.slice(9, 15), 44) }, { s: 'ice', poly: tube(PERIPLE.slice(21, 31), 36) }, { s: 'sand', poly: tube(PERIPLE.slice(55, 60), 44) }], forces: [...flux(PERIPLE.slice(38, 47), 30, 190)], bumps: pierres([[424, 440, 11], [430, 100, 11]]) },
];
