import type { Course, V } from './course.ts';

/**
 * Parcours courts et lisibles : une seule idée de jeu par terrain, indiquée en commentaire.
 * Même repère que courses.ts (360 × 600). `tee` : zone de départ [x, y, largeur, hauteur], entièrement jouable.
 */
const box = (x: number, y: number, X: number, Y: number): V[] => [[x, y], [X, y], [X, Y], [x, Y]];
const oct = (x: number, y: number, X: number, Y: number, k: number): V[] => [[x + k, y], [X - k, y], [X, y + k], [X, Y - k], [X - k, Y], [x + k, Y], [x, Y - k], [x, y + k]];
const red = 'rubber' as const, roc = 'stone' as const;

export const TERRAINS: Course[] = [
  // --- terrains ouverts
  { // rien du tout : dosage, et duel de balles
    id: 'pre', name: 'Le Grand Pré', theme: 'jardin', diff: 1, limit: 60, tip: 'Rien sur le chemin : seul le dosage compte.',
    outline: box(24, 24, 336, 576), tee: [44, 486, 272, 56], start: [180, 514], hole: [180, 112],
  },
  { // quatre murs inclinés : manquer le trou ramène la balle au centre
    id: 'losange', name: 'Le Losange', theme: 'desert', diff: 1, limit: 60, tip: 'Les murs penchés renvoient vers le milieu. Vise un peu trop fort plutôt que trop court.',
    outline: [[140, 24], [220, 24], [336, 250], [336, 350], [220, 576], [140, 576], [24, 350], [24, 250]], tee: [132, 450, 96, 88], start: [180, 500], hole: [180, 92],
  },
  { // couloir en diagonale, sans obstacle
    id: 'diagonale', name: 'La Diagonale', theme: 'plage', diff: 1, limit: 60, tip: 'Un seul couloir, en biais. Le long tir droit existe : trouve ton angle.',
    outline: [[24, 420], [24, 576], [160, 576], [336, 180], [336, 24], [200, 24]], tee: [32, 470, 126, 88], start: [82, 514], hole: [278, 86],
  },
  { // île sans bord : tout tir trop long tombe
    id: 'radeau', name: 'Le Radeau', theme: 'iles', diff: 2, limit: 70, tip: 'Aucun bord : trop fort, tu tombes. Et une balle adverse près du vide est une cible.',
    outline: [[16, 16], [344, 16], [344, 584], [16, 584]], tee: [62, 466, 236, 78], start: [180, 512], hole: [180, 122],
    grounds: [{ s: 'water', rect: [0, 0, 360, 600] }, { s: 'grass', poly: [[76, 52], [284, 52], [318, 96], [318, 520], [284, 564], [76, 564], [42, 520], [42, 96]] }],
  },
  { // glace, rien d'autre
    id: 'patinoire', name: 'La Patinoire', theme: 'neige', diff: 2, limit: 70, tip: 'Tout glisse. Le petit rond d’herbe autour du trou est ton seul frein.',
    outline: oct(24, 24, 336, 576, 60), tee: [82, 500, 196, 62], start: [180, 536], hole: [180, 150],
    grounds: [{ s: 'ice', rect: [24, 24, 312, 474] }, { s: 'grass', circle: [180, 150, 46] }],
  },
  // --- un seul obstacle
  { // un tronc pile dans l'axe
    id: 'souche', name: 'La Vieille Souche', theme: 'foret', diff: 1, limit: 60, tip: 'Une souche cache le trou. Écarte-toi dans la zone de départ, ou joue la bande.',
    outline: oct(24, 40, 336, 560, 70), tee: [96, 466, 168, 84], start: [180, 510], hole: [180, 116], bumps: [{ x: 180, y: 264, r: 46 }],
  },
  { // une niche ouverte vers le haut : il faut passer derrière et revenir par la bande du fond
    id: 'paravent', name: 'Le Paravent', theme: 'chateau', diff: 2, limit: 65, edge: roc, tip: 'La niche ne s’ouvre que par le haut. Passe sur le côté et reviens par la bande du fond.',
    outline: box(24, 40, 336, 560), tee: [44, 468, 272, 72], start: [180, 504], hole: [180, 200], solids: [{ p: [[106, 158], [130, 158], [130, 236], [230, 236], [230, 158], [254, 158], [254, 262], [106, 262]], m: roc }],
  },
  { // une mare ronde au milieu
    id: 'etang', name: 'L’Étang', theme: 'jardin', diff: 2, limit: 65, tip: 'Contourne l’eau par la bande, ou frôle le bord. Attention à qui te suit !',
    outline: oct(24, 24, 336, 576, 46), tee: [96, 474, 168, 84], start: [180, 520], hole: [180, 104], grounds: [{ s: 'water', circle: [180, 290, 84] }],
  },
  { // une bande de sable devant le trou, un passage de chaque côté
    id: 'banc', name: 'Le Banc de Sable', theme: 'plage', diff: 1, limit: 65, tip: 'Le sable freine tout. Tire fort par-dessus, ou finesse par le côté.',
    outline: box(24, 24, 336, 576), tee: [44, 484, 272, 66], start: [180, 518], hole: [180, 104], grounds: [{ s: 'sand', poly: [[76, 200], [180, 180], [284, 200], [292, 262], [180, 284], [68, 262]] }],
  },
  // --- rebonds et murs inclinés
  { // deux coins à 45° : un tir droit fait tout le parcours
    id: 'zigzag', name: 'Le Zigzag', theme: 'jardin', diff: 2, limit: 70, tip: 'Tire tout droit et fort : les deux pans coupés font le reste.',
    outline: [[24, 370], [24, 576], [128, 576], [128, 410], [240, 410], [336, 314], [336, 24], [232, 24], [232, 300], [94, 300]], tee: [32, 456, 88, 104], start: [50, 520], hole: [292, 82],
  },
  { // murs rouges tout autour : une petite boîte qui renvoie tout
    id: 'ressorts', name: 'La Boîte à Ressorts', theme: 'usine', diff: 2, limit: 60, edge: red, tip: 'Les bords rouges renvoient plus fort qu’ils ne reçoivent. Un petit tir voyage loin.',
    outline: oct(60, 130, 300, 470, 40), tee: [96, 380, 168, 74], start: [180, 426], hole: [180, 214], bars: [{ a: [150, 262], b: [210, 262], r: 5 }],
  },
  { // cinq champignons élastiques
    id: 'flipper', name: 'Le Flipper', theme: 'usine', diff: 3, limit: 75, tip: 'Cinq plots élastiques : passe entre eux, ou laisse-les travailler pour toi.',
    outline: oct(24, 24, 336, 576, 54), tee: [104, 466, 150, 92], start: [180, 520], hole: [180, 96],
    bumps: [[180, 366], [96, 286], [264, 286], [136, 190], [224, 190]].map(([x, y]) => ({ x, y, r: 22, m: red })),
  },
  { // deux longs murs élastiques parallèles
    id: 'pingpong', name: 'Ping-Pong', theme: 'usine', diff: 3, limit: 75, tip: 'Entre les deux murs rouges, la balle ne s’arrête plus. Par l’extérieur, c’est plus sage.',
    outline: box(24, 24, 336, 576), tee: [104, 440, 150, 118], start: [180, 510], hole: [180, 92],
    bars: [{ a: [122, 210], b: [122, 410], r: 6, m: red }, { a: [238, 210], b: [238, 410], r: 6, m: red }, { a: [136, 146], b: [224, 146], r: 6 }],
  },
  { // trois étagères penchées : la balle descend l'escalier à l'envers
    id: 'escalier', name: 'L’Escalier', theme: 'montagne', diff: 3, limit: 80, tip: 'Trois murs penchés. Fort dans l’angle, la balle rebondit d’une marche à l’autre.',
    outline: box(24, 24, 336, 576), tee: [44, 484, 200, 72], start: [140, 524], hole: [84, 86],
    bars: [{ a: [24, 436], b: [214, 396], r: 6, m: roc }, { a: [336, 316], b: [146, 276], r: 6, m: roc }, { a: [24, 196], b: [214, 156], r: 6, m: roc }],
  },
  { // deux murs qui se resserrent vers un goulot
    id: 'entonnoir', name: 'L’Entonnoir', theme: 'desert', diff: 2, limit: 65, tip: 'Les deux grands murs guident la balle vers le goulot. Vise la force, pas l’angle.',
    outline: [[24, 576], [24, 340], [142, 200], [142, 110], [96, 70], [96, 24], [264, 24], [264, 70], [218, 110], [218, 200], [336, 340], [336, 576]], tee: [44, 492, 272, 64], start: [180, 524], hole: [180, 62],
  },
  { // gorge étroite aux parois brisées
    id: 'canyon', name: 'Le Canyon', theme: 'desert', diff: 3, limit: 80, edge: roc, tip: 'Une gorge en trois coudes. Chaque paroi penchée donne un angle.',
    outline: [[200, 576], [60, 576], [60, 480], [196, 340], [40, 200], [40, 90], [120, 24], [320, 24], [320, 130], [170, 130], [160, 180], [326, 330], [326, 370]], tee: [68, 484, 130, 80], start: [130, 530], hole: [276, 78],
  },
  // --- très courts
  { // tout petit terrain, une bande et c'est dedans
    id: 'mouchoir', name: 'Mouchoir de Poche', theme: 'plage', diff: 1, limit: 45, tip: 'Le trou en un est à portée : une bande, pas plus.',
    outline: box(74, 170, 286, 440), tee: [82, 356, 196, 76], start: [180, 402], hole: [180, 216], bars: [{ a: [134, 270], b: [226, 270], r: 6 }],
  },
  { // petit coude
    id: 'crochet', name: 'Le Crochet', theme: 'chateau', diff: 1, limit: 45, edge: roc, tip: 'Le trou est juste au coin. Le grand pan coupé t’y emmène d’un tir.',
    outline: [[120, 180], [310, 180], [310, 290], [170, 290], [170, 430], [56, 430], [56, 244]], tee: [64, 340, 98, 82], start: [113, 386], hole: [262, 236],
  },
  { // croix : trois bras, un seul trou
    id: 'croix', name: 'La Croisée', theme: 'chateau', diff: 2, limit: 60, tip: 'Le trou se cache dans le bras droit. Le bras gauche peut te le rendre.',
    outline: [[118, 90], [242, 90], [242, 220], [336, 220], [336, 344], [242, 344], [242, 510], [118, 510], [118, 344], [24, 344], [24, 220], [118, 220]], tee: [126, 416, 108, 84], start: [180, 456], hole: [292, 282],
  },
  // --- un peu d'eau
  { // une rivière, un seul gué
    id: 'gue', name: 'Le Gué', theme: 'foret', diff: 2, limit: 70, tip: 'Un seul passage à travers l’eau. Prends la bande de gauche, ou pose-toi d’abord devant le gué.',
    outline: box(24, 24, 336, 576), tee: [196, 440, 120, 116], start: [256, 510], hole: [264, 92],
    grounds: [{ s: 'water', rect: [24, 272, 74, 62] }, { s: 'water', rect: [192, 272, 144, 62] }],
  },
  { // le trou est au bout d'une langue de terre
    id: 'presquile', name: 'La Presqu’île', theme: 'plage', diff: 3, limit: 75, tip: 'L’eau entoure le trou sur trois côtés. Arrive doucement, et ne traîne pas au bord.',
    outline: oct(24, 24, 336, 576, 40), tee: [66, 490, 228, 62], start: [180, 520], hole: [180, 132],
    grounds: [{ s: 'water', rect: [24, 24, 312, 246] }, { s: 'grass', poly: [[112, 276], [120, 92], [150, 66], [210, 66], [240, 92], [248, 276]] }],
  },
  { // chaussée large entre deux lacs de lave : tirs offensifs
    id: 'chaussee', name: 'La Chaussée', theme: 'volcan', diff: 3, limit: 75, tip: 'La chaussée est large, mais sans garde-fou. Pousse avant d’être poussé.',
    outline: oct(24, 24, 336, 576, 40), tee: [104, 470, 150, 84], start: [180, 520], hole: [180, 94],
    grounds: [{ s: 'water', poly: [[24, 176], [100, 190], [112, 300], [100, 410], [24, 424]] }, { s: 'water', poly: [[336, 176], [260, 190], [248, 300], [260, 410], [336, 424]] }],
    bumps: [{ x: 180, y: 296, r: 24, m: roc }],
  },
  // --- plusieurs trajectoires
  { // petite porte dans l'axe, grande porte à l'écart
    id: 'portes', name: 'Les Deux Portes', theme: 'chateau', diff: 3, limit: 75, edge: roc, tip: 'La petite porte donne droit sur le trou. La grande demande un tir de plus… ou une belle bande.',
    outline: box(24, 24, 336, 576), tee: [32, 390, 150, 166], start: [68, 500], hole: [126, 104],
    solids: [{ p: box(24, 290, 92, 314), m: roc }, { p: box(130, 290, 240, 314), m: roc }],
  },
  { // îlot central : court et étroit à gauche, long et large à droite
    id: 'fourche', name: 'La Fourche', theme: 'montagne', diff: 3, limit: 80, tip: 'À gauche, court mais au ras de l’eau. À droite, large et sans danger.',
    outline: oct(24, 24, 336, 576, 40), tee: [102, 478, 196, 84], start: [180, 522], hole: [96, 92],
    grounds: [{ s: 'water', rect: [24, 230, 38, 150] }], solids: [{ p: [[136, 170], [186, 146], [222, 200], [212, 400], [172, 446], [124, 390]], m: roc }],
  },
  { // neuf quilles en quinconce
    id: 'quilles', name: 'Les Quilles', theme: 'neige', diff: 3, limit: 75, tip: 'Des couloirs droits se cachent entre les quilles. Cherche-les avant de poser ta balle.',
    outline: box(24, 24, 336, 576), tee: [102, 470, 156, 84], start: [180, 516], hole: [180, 92],
    bumps: [[180, 396], [116, 330], [244, 330], [66, 262], [180, 262], [294, 262], [128, 186], [232, 186], [180, 138]].map(([x, y]) => ({ x, y, r: 14, m: roc })),
  },
  // --- couloirs, recoins et choix : deux trous ou deux départs
  { // deux trous : le proche est au bord de l'eau, le lointain demande une bande
    id: 'jumeaux', name: 'Les Jumeaux', theme: 'jardin', diff: 2, limit: 70, tip: 'Deux trous, un seul suffit. Celui de gauche est risqué, celui de droite se mérite.',
    outline: box(24, 24, 336, 576), tee: [102, 478, 156, 84], start: [180, 520], hole: [78, 236], hole2: [282, 82],
    grounds: [{ s: 'water', rect: [24, 120, 100, 84] }], solids: [{ p: [[216, 150], [312, 150], [312, 176], [242, 176], [216, 202]], m: roc }],
  },
  { // deux départs : couloir direct en montée, ou détour plat
    id: 'rives', name: 'Les Deux Rives', theme: 'montagne', diff: 3, limit: 80, edge: roc, tip: 'Deux départs. À gauche, droit mais en montée. À droite, plat mais il faut une bande.',
    outline: box(24, 24, 336, 576), tee: [38, 470, 84, 90], tee2: [226, 470, 96, 90], start: [80, 520], hole: [104, 92],
    forces: [{ k: 'slope', rect: [24, 216, 112, 190], dir: [0, 1], f: 190 }], solids: [{ p: box(136, 190, 212, 576), m: roc }], bars: [{ a: [212, 300], b: [262, 300], r: 6, m: roc }],
  },
  { // salles et couloirs à angle droit
    id: 'donjon', name: 'Le Donjon', theme: 'chateau', diff: 4, limit: 90, edge: roc, tip: 'Trois salles, deux passages. Place-toi bien avant de franchir la porte.',
    outline: [[24, 576], [24, 420], [76, 420], [76, 320], [24, 320], [24, 60], [204, 60], [204, 130], [336, 130], [336, 340], [226, 340], [226, 224], [160, 224], [160, 420], [336, 420], [336, 576]], tee: [206, 436, 114, 124], start: [250, 500], hole: [284, 296], bumps: [{ x: 98, y: 150, r: 18, m: roc }],
  },
  { // pente de travers : viser plus haut que le trou
    id: 'devers', name: 'Le Dévers', theme: 'foret', diff: 3, limit: 75, tip: 'La pente tire vers l’eau. Vise à droite et laisse-la te ramener.',
    outline: box(24, 24, 336, 576), tee: [142, 476, 186, 84], start: [246, 516], hole: [150, 96],
    grounds: [{ s: 'water', rect: [24, 190, 44, 230] }], forces: [{ k: 'slope', rect: [68, 190, 268, 230], dir: [-1, 0], f: 170 }],
  },
  { // ponton en équerre sans garde-corps
    id: 'jetee', name: 'La Jetée', theme: 'plage', diff: 4, limit: 90, tip: 'Un ponton large, sans rambarde. Le bon endroit pour pousser quelqu’un à l’eau.',
    outline: box(24, 24, 336, 576), tee: [48, 456, 124, 92], start: [110, 516], hole: [262, 126],
    grounds: [{ s: 'water', rect: [24, 24, 312, 552] }, { s: 'grass', poly: [[46, 562], [46, 60], [314, 60], [314, 188], [174, 188], [174, 562]] }],
  },
  { // quatre niches, deux trous
    id: 'peigne', name: 'Le Peigne', theme: 'usine', diff: 3, limit: 75, tip: 'Quatre niches, deux trous aux extrémités. Trouve l’angle qui entre droit.',
    outline: box(24, 24, 336, 576), tee: [104, 446, 150, 108], start: [180, 506], hole: [62, 62], hole2: [298, 62],
    bars: [102, 180, 258].map((x) => ({ a: [x, 24] as V, b: [x, 170] as V, r: 6 })), bumps: [{ x: 180, y: 300, r: 20, m: red }],
  },
  { // couloir replié, pans coupés, pente qui aide
    id: 'serpent', name: 'Le Serpent', theme: 'desert', diff: 4, limit: 90, tip: 'Chaque virage a son pan coupé. Un tir franc peut en enchaîner plusieurs.',
    outline: [[24, 576], [24, 474], [240, 474], [240, 390], [90, 390], [24, 324], [24, 146], [90, 80], [336, 80], [336, 184], [122, 184], [122, 288], [270, 288], [336, 354], [336, 510], [270, 576]], tee: [32, 484, 196, 84], start: [100, 526], hole: [292, 132],
    forces: [{ k: 'slope', rect: [130, 288, 120, 102], dir: [-1, 0], f: 180 }],
  },
];
