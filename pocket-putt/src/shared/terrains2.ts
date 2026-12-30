import type { Bar, Course, V } from './course.ts';

/**
 * Troisième série : murs diagonaux, longs couloirs, îlots, raccourcis risqués, zones à flèches et scotch.
 * Chaque terrain pose une question de placement, de force ou de précision. Tous sont réalisables avec la balle de départ (vérifié par test/terrains.test.ts).
 */
const box = (x: number, y: number, X: number, Y: number): V[] => [[x, y], [X, y], [X, Y], [x, Y]];
const cut = (x: number, y: number, X: number, Y: number, k: number): V[] => [[x + k, y], [X - k, y], [X, y + k], [X, Y - k], [X - k, Y], [x + k, Y], [x, Y - k], [x, y + k]];
const mur = (a: V, b: V, r = 8, m?: Bar['m']): Bar => ({ a, b, r, ...(m ? { m } : {}) });
const roc = 'stone' as const, sea = { s: 'water' as const, rect: [0, 0, 360, 600] as [number, number, number, number] };

export const TERRAINS2: Course[] = [
  // --- murs diagonaux et bandes
  { // deux chevrons décalés : l'angle du premier mur donne celui du second
    id: 'chevrons', name: 'Les Chevrons', theme: 'jardin', diff: 3, limit: 80, tip: 'Chaque mur penché renvoie vers l’ouverture suivante. Cherche l’angle, pas la force.',
    outline: cut(24, 24, 336, 576, 24), tee: [40, 490, 150, 64], start: [110, 524], hole: [290, 84],
    bars: [mur([24, 440], [196, 340]), mur([336, 330], [150, 216]), mur([24, 226], [92, 186]), mur([336, 172], [232, 112])],
  },
  { // losange plein au centre, trou dans l'angle : une bande de chaque côté
    id: 'billard', name: 'Une Bande', theme: 'chateau', diff: 1, limit: 60, edge: roc, tip: 'Une seule bande suffit, à gauche comme à droite. Place-toi pour trouver la tienne.',
    outline: box(24, 60, 336, 560), tee: [90, 470, 180, 70], start: [180, 512], hole: [180, 128], solids: [{ p: [[180, 210], [262, 300], [180, 390], [98, 300]], m: roc }],
  },
  { // boomerang : le coude renvoie tout droit
    id: 'boomerang', name: 'Le Boomerang', theme: 'desert', diff: 2, limit: 65, tip: 'Le coude est un miroir : bien touché, il donne le trou en un coup.',
    outline: [[24, 40], [150, 40], [336, 250], [336, 350], [150, 560], [24, 560], [24, 440], [168, 300], [24, 160]], tee: [36, 470, 96, 74], start: [82, 512], hole: [80, 92],
  },
  { // deux diagonales qui se croisent sans se toucher : le centre est la clé
    id: 'croisillon', name: 'Le Croisillon', theme: 'usine', diff: 3, limit: 80, tip: 'Tout droit par le petit passage du centre, ou en deux bandes par les côtés.',
    outline: cut(24, 24, 336, 576, 40), tee: [104, 494, 152, 62], start: [180, 526], hole: [180, 84],
    bars: [mur([70, 420], [158, 324]), mur([290, 420], [202, 324]), mur([158, 250], [92, 176]), mur([202, 250], [268, 176])],
  },
  { // dents de scie : on serpente ou on ricoche
    id: 'scie', name: 'Les Dents de Scie', theme: 'montagne', diff: 3, limit: 80, tip: 'Les dents se répondent d’un bord à l’autre. Un tir en biais passe entre deux pointes.',
    outline: box(24, 24, 336, 576), tee: [44, 496, 272, 60], start: [180, 526], hole: [66, 72],
    solids: [{ p: [[24, 470], [190, 420], [24, 370]] }, { p: [[336, 366], [160, 316], [336, 266]] }, { p: [[24, 262], [196, 212], [24, 162]] }, { p: [[336, 158], [204, 118], [336, 78]] }],
  },
  { // longs couloirs, deux virages coupés
    id: 'epingle', name: 'L’Épingle', theme: 'plage', diff: 2, limit: 75, tip: 'Un aller, un retour. Les deux pans coupés du fond font tourner la balle toute seule.',
    outline: [[24, 576], [24, 92], [92, 24], [268, 24], [336, 92], [336, 576], [206, 576], [206, 166], [154, 166], [154, 576]], tee: [32, 470, 114, 96], start: [89, 524], hole: [270, 520],
  },
  { // spirale carrée : le raccourci est une fente
    id: 'spirale', name: 'Le Colimaçon', theme: 'chateau', diff: 4, limit: 95, edge: roc, tip: 'Tu peux suivre le couloir… ou viser la fente du mur du bas.',
    outline: box(24, 60, 336, 560), tee: [36, 484, 130, 62], start: [100, 518], hole: [186, 300],
    solids: [{ p: box(104, 440, 160, 456), m: roc }, { p: box(192, 440, 336, 456), m: roc }, { p: box(104, 146, 120, 456), m: roc }, { p: box(120, 146, 262, 162), m: roc }, { p: box(246, 162, 262, 370), m: roc }],
  },
  { // tamis de petites bornes, un couloir droit caché
    id: 'tamis', name: 'Le Tamis', theme: 'foret', diff: 3, limit: 75, tip: 'Un couloir parfaitement droit traverse les bornes. Il part du bord de la zone de départ.',
    outline: box(24, 24, 336, 576), tee: [50, 490, 260, 64], start: [180, 526], hole: [92, 80],
    bumps: [[60, 400], [128, 400], [196, 400], [264, 400], [40, 320], [150, 320], [228, 320], [300, 320], [58, 240], [126, 240], [204, 240], [276, 240], [150, 164], [234, 164], [40, 164]].map(([x, y]) => ({ x, y, r: 11 })),
  },
  // --- eau, îlots et passages étroits
  { // chapelet d'îlots : de grands ronds reliés par des passerelles de largeurs différentes
    id: 'chapelet', name: 'Le Chapelet', theme: 'iles', diff: 4, limit: 95, tip: 'Trois îlots pour souffler. La grande passerelle de droite évite celui du milieu, si ton tir est droit.',
    outline: box(16, 16, 344, 584), tee: [92, 490, 150, 62], start: [160, 522], hole: [120, 92],
    grounds: [sea, { s: 'grass', poly: cut(66, 456, 300, 566, 26) }, { s: 'grass', circle: [120, 336, 58] }, { s: 'grass', poly: cut(56, 40, 306, 170, 26) }, { s: 'grass', rect: [94, 384, 54, 80], look: 'planks' }, { s: 'grass', rect: [90, 162, 56, 126], look: 'planks' }, { s: 'grass', rect: [236, 162, 48, 304], look: 'planks' }],
    bars: [mur([92, 566], [274, 566], 5), mur([56, 60], [80, 40], 5), mur([80, 40], [282, 40], 5), mur([282, 40], [306, 66], 5)],
  },
  { // digue autour d'un lagon : fort par-dessus le coin, ou sage en suivant
    id: 'lagune', name: 'La Lagune', theme: 'plage', diff: 3, limit: 80, tip: 'Le trou est en face. La digue de droite est large, celle de gauche est un fil.',
    outline: cut(24, 24, 336, 576, 60), tee: [104, 488, 152, 70], start: [180, 528], hole: [180, 86],
    grounds: [{ s: 'water', poly: [[62, 200], [120, 160], [216, 160], [246, 200], [246, 400], [212, 440], [120, 440], [62, 400]] }], bumps: [{ x: 180, y: 140, r: 9 }],
  },
  { // atoll : anneau d'herbe, petite île centrale
    id: 'atoll', name: 'L’Atoll', theme: 'plage', diff: 4, limit: 90, tip: 'Tout droit, l’île du centre est ta seule escale. Sinon, l’anneau fait le tour.',
    outline: box(16, 16, 344, 584), tee: [110, 488, 140, 60], start: [180, 520], hole: [180, 84],
    grounds: [sea, { s: 'grass', poly: cut(34, 40, 326, 564, 80) }, { s: 'water', poly: cut(92, 140, 268, 462, 50) }, { s: 'grass', poly: cut(142, 240, 218, 360, 16) }, { s: 'grass', rect: [164, 356, 32, 110], look: 'planks' }, { s: 'grass', rect: [168, 134, 24, 110], look: 'planks' }],
  },
  { // passage étroit en ligne droite, ou grand tour
    id: 'fente', name: 'La Fente', theme: 'montagne', diff: 2, limit: 65, edge: roc, tip: 'La fente va droit au trou. Si ta balle manque de précision, le détour ne coûte qu’un tir.',
    outline: box(24, 24, 336, 576), tee: [60, 476, 220, 80], start: [170, 520], hole: [124, 82],
    solids: [{ p: box(24, 230, 108, 340), m: roc }, { p: box(140, 230, 262, 340), m: roc }],
  },
  { // trois passerelles : plus elle est courte, plus elle est fine
    id: 'passerelles', name: 'Les Trois Ponts', theme: 'foret', diff: 3, limit: 80, tip: 'Trois ponts, trois largeurs. Le plus fin est pile dans l’axe du trou.',
    outline: box(24, 24, 336, 576), tee: [44, 474, 272, 82], start: [180, 518], hole: [96, 84],
    grounds: [{ s: 'water', rect: [24, 200, 312, 196] }, { s: 'grass', rect: [84, 196, 25, 204], look: 'planks' }, { s: 'grass', rect: [172, 196, 40, 204], look: 'planks' }, { s: 'grass', rect: [262, 196, 62, 204], look: 'planks' }],
  },
  { // l'eau mord les angles, le terrain se resserre jusqu'au trou
    id: 'delta', name: 'Le Delta', theme: 'desert', diff: 2, limit: 65, tip: 'Plus tu avances, plus l’eau se rapproche. Un tir court laisse un second tir facile.',
    outline: box(24, 24, 336, 576), tee: [54, 484, 252, 70], start: [180, 522], hole: [180, 76],
    grounds: [{ s: 'water', poly: [[24, 24], [122, 24], [136, 120], [24, 400]] }, { s: 'water', poly: [[336, 24], [238, 24], [224, 120], [336, 400]] }],
  },
  { // corniche en diagonale, sans bord, un rocher au milieu
    id: 'corniche', name: 'La Corniche', theme: 'iles', diff: 3, limit: 85, tip: 'Pas de bord. Le rocher garde le milieu : passe à gauche, ou sers-t’en pour freiner.',
    outline: box(16, 16, 344, 584), tee: [188, 476, 114, 72], start: [244, 514], hole: [102, 92],
    grounds: [sea, { s: 'grass', poly: [[162, 566], [320, 566], [330, 440], [206, 184], [192, 40], [40, 40], [34, 170], [150, 420]] }], bumps: [{ x: 188, y: 300, r: 20, m: roc }],
  },
  // --- sable stratégique
  { // mer de sable, chemin de pelouse en zigzag
    id: 'oasis', name: 'La Piste des Oasis', theme: 'desert', diff: 3, limit: 85, tip: 'D’oasis en oasis, ta balle roule bien. Par le sable, c’est plus court mais bien plus lent.',
    outline: cut(24, 24, 336, 576, 30), tee: [110, 494, 140, 62], start: [180, 526], hole: [92, 90],
    grounds: [{ s: 'sand', rect: [24, 24, 312, 552] }, { s: 'grass', poly: cut(94, 478, 266, 576, 20) }, { s: 'grass', poly: [[196, 486], [256, 486], [312, 350], [252, 330]] }, { s: 'grass', circle: [272, 330, 48] }, { s: 'grass', poly: [[250, 372], [270, 290], [130, 200], [104, 252]] }, { s: 'grass', circle: [104, 222, 44] }, { s: 'grass', rect: [68, 90, 50, 140] }, { s: 'grass', circle: [92, 90, 42] }], bumps: [{ x: 190, y: 380, r: 18 }],
  },
  { // le trou sur une butte de sable : il faut l'atteindre par la rampe d'herbe
    id: 'sablier', name: 'Le Sablier', theme: 'plage', diff: 2, limit: 70, tip: 'Le goulot est étroit et le sable t’attend de chaque côté. Droit et franc, tu passes.',
    outline: [[24, 24], [336, 24], [336, 170], [216, 290], [216, 320], [336, 440], [336, 576], [24, 576], [24, 440], [144, 320], [144, 290], [24, 170]], tee: [60, 496, 240, 60], start: [180, 528], hole: [180, 78],
    grounds: [{ s: 'sand', poly: [[24, 170], [24, 100], [150, 224], [144, 290]] }, { s: 'sand', poly: [[336, 170], [336, 100], [210, 224], [216, 290]] }],
  },
  // --- zones à flèches
  { // deux courants contraires, des abris derrière les murs
    id: 'courants', name: 'Courants Contraires', theme: 'foret', diff: 4, limit: 95, tip: 'En bas, tout part à droite ; en haut, tout part à gauche. Les murets sont tes abris.',
    outline: box(24, 24, 336, 576), tee: [36, 494, 130, 62], start: [100, 528], hole: [282, 76],
    grounds: [{ s: 'water', rect: [306, 330, 30, 130] }, { s: 'water', rect: [24, 150, 30, 130] }],
    forces: [{ k: 'slope', rect: [54, 330, 252, 130], dir: [1, 0], f: 180 }, { k: 'slope', rect: [54, 150, 252, 130], dir: [-1, 0], f: 180 }], bars: [mur([282, 352], [282, 440], 7), mur([76, 172], [76, 258], 7)],
  },
  { // tapis central : fort coup de pouce, puis un mur à éviter
    id: 'rapide', name: 'La Voie Rapide', theme: 'usine', diff: 3, limit: 80, tip: 'La voie du milieu accélère tout. Prends-la de biais, sinon le mur te renvoie.',
    outline: box(24, 24, 336, 576), tee: [44, 496, 272, 60], start: [180, 528], hole: [66, 78],
    forces: [{ k: 'boost', rect: [160, 300, 40, 120], dir: [0, -1], f: 480 }], bars: [mur([110, 300], [110, 420], 6), mur([250, 300], [250, 420], 6), mur([140, 190], [220, 150], 8)], grounds: [{ s: 'sand', rect: [24, 300, 80, 120] }, { s: 'sand', rect: [256, 300, 80, 120] }],
  },
  { // les pentes ramènent vers le milieu : un tir puissant suit le lit
    id: 'ravine', name: 'La Ravine', theme: 'montagne', diff: 2, limit: 70, tip: 'Les deux versants ramènent au milieu. Vise large, la pente corrige.',
    outline: cut(24, 24, 336, 576, 30), tee: [60, 490, 240, 66], start: [180, 526], hole: [180, 82],
    forces: [{ k: 'slope', rect: [24, 180, 116, 230], dir: [1, 0], f: 170 }, { k: 'slope', rect: [220, 180, 116, 230], dir: [-1, 0], f: 170 }], bumps: [{ x: 180, y: 296, r: 15, m: roc }],
  },
  // --- scotch : freine presque tout, sauf une balle huilée
  { // une bande collante en travers, une ouverture de chaque côté
    id: 'ruban', name: 'Le Ruban', theme: 'jardin', diff: 2, limit: 70, tip: 'Le scotch orange avale ta vitesse. Passe par un bord… ou huile ta balle et tire tout droit.',
    outline: box(24, 24, 336, 576), tee: [90, 484, 180, 70], start: [180, 522], hole: [180, 92], grounds: [{ s: 'tape', poly: [[76, 262], [284, 262], [284, 318], [76, 318]] }],
  },
  { // collier de scotch autour du trou, ouvert vers le fond
    id: 'collier', name: 'Le Collier', theme: 'usine', diff: 3, limit: 80, tip: 'Le collier s’ouvre du côté du fond. Une bande au bon dosage, et tu y es.',
    outline: cut(24, 24, 336, 576, 36), tee: [80, 482, 200, 72], start: [180, 520], hole: [180, 190],
    grounds: [{ s: 'tape', poly: [[104, 130], [130, 130], [130, 240], [230, 240], [230, 130], [256, 130], [256, 268], [104, 268]] }],
  },
  { // glace, et un coussin de scotch qui sauve de l'eau
    id: 'frein', name: 'Le Frein d’Urgence', theme: 'neige', diff: 3, limit: 80, tip: 'Sur cette glace, le scotch est ton ami : il arrête la balle avant l’eau.',
    outline: box(24, 24, 336, 576), tee: [90, 494, 180, 62], start: [180, 526], hole: [180, 158],
    grounds: [{ s: 'ice', rect: [24, 176, 312, 300] }, { s: 'water', rect: [24, 24, 312, 64] }, { s: 'tape', rect: [70, 88, 220, 30] }, { s: 'water', rect: [24, 260, 60, 120] }, { s: 'water', rect: [276, 260, 60, 120] }],
  },
  { // court et collant à gauche, long et propre à droite
    id: 'raccourci', name: 'Le Raccourci Collant', theme: 'chateau', diff: 3, limit: 80, edge: roc, tip: 'Le couloir de gauche est court mais collant. À droite, une bande de plus et rien ne freine.',
    outline: box(24, 24, 336, 576), tee: [40, 484, 180, 72], start: [90, 522], hole: [84, 86],
    solids: [{ p: [[142, 170], [172, 146], [240, 220], [240, 380], [142, 420]], m: roc }], grounds: [{ s: 'tape', rect: [24, 250, 118, 60] }],
  },
  { // les flèches poussent vers le scotch
    id: 'piege', name: 'Le Piège Orange', theme: 'usine', diff: 4, limit: 90, tip: 'Les flèches t’emmènent droit dans le scotch. Longe le mur de gauche, ou sors l’huile.',
    outline: box(24, 24, 336, 576), tee: [44, 490, 200, 66], start: [130, 526], hole: [250, 84],
    forces: [{ k: 'slope', rect: [92, 210, 168, 190], dir: [1, 0], f: 190 }], grounds: [{ s: 'tape', rect: [260, 210, 76, 190] }], bars: [mur([176, 150], [336, 150], 7)],
  },
  { // dalles de scotch en quinconce : les allées droites existent
    id: 'dalles', name: 'Les Dalles', theme: 'plage', diff: 4, limit: 90, tip: 'Entre les dalles, il reste des allées en diagonale. Ta place au départ décide de tout.',
    outline: box(24, 24, 336, 576), tee: [44, 494, 272, 62], start: [180, 526], hole: [180, 78],
    grounds: [[60, 370], [156, 370], [252, 370], [108, 280], [204, 280], [60, 190], [156, 190], [252, 190]].map(([x, y]) => ({ s: 'tape' as const, rect: [x, y, 48, 48] as [number, number, number, number] })),
  },
];
