import type { Bar, Bump, Course, Force, Ground, Mat, Pad, Shape, Solid, V } from './course.ts';

/**
 * Cinquième série : la forme avant les obstacles. Spirales, ovales, couloirs courbes, bumpers, catapultes et tourbillons.
 * Chaque terrain a sa propre silhouette et une seule idée. Les murs courbes sont des rails lisses : la balle les suit au lieu de s'y casser.
 * Les courbes sont calculées puis arrondies au dixième, donc identiques sur tous les appareils.
 */
const q = (x: number) => Math.round(x * 10) / 10;
/** Arc de cercle ou d'ellipse, de a0 à a1 en degrés (0 : droite, 90 : bas). */
export const arc = (cx: number, cy: number, r: number, a0: number, a1: number, ry = r, n = Math.max(3, Math.ceil(Math.abs(a1 - a0) / 11))): V[] => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [q(cx + r * Math.cos(a)), q(cy + ry * Math.sin(a))]; });
export const oval = (cx: number, cy: number, rx: number, ry = rx, n = 34) => arc(cx, cy, rx, 0, 360 - 360 / n, ry, n - 1);
/** Rectangle aux coins arrondis. */
export const rond = (x: number, y: number, X: number, Y: number, r: number): V[] => [...arc(X - r, y + r, r, -90, 0), ...arc(X - r, Y - r, r, 0, 90), ...arc(x + r, Y - r, r, 90, 180), ...arc(x + r, y + r, r, 180, 270)];
/** Courbe lisse passant par tous les points. */
export const curve = (p: V[], n = 7): V[] => { const out: V[] = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let j = 0; j < n; j++) { const t = j / n, f = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); out.push([q(f(0)), q(f(1))]); } } out.push(p[p.length - 1]); return out; };
const nor = (p: V[], i: number): V => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
const side = (p: V[], w: number): V[] => p.map((v, i) => { const n = nor(p, i); return [q(v[0] + n[0] * w), q(v[1] + n[1] * w)]; });
/** Couloir de demi-largeur w le long d'un chemin, bouts arrondis. */
export const tube = (p: V[], w: number): V[] => { const cap = (i: number, s: number): V[] => { const n = nor(p, i), [x, y] = p[i]; return [-60, -30, 0, 30, 60].map((d) => { const a = (d * Math.PI) / 180, c = Math.cos(a), z = Math.sin(a) * s; return [q(x + w * (n[1] * s * c + n[0] * z)), q(y + w * (-n[0] * s * c + n[1] * z))] as V; }); }; return [...side(p, -w), ...cap(p.length - 1, 1), ...side(p, w).reverse(), ...cap(0, -1)]; };
/** Courant qui suit un chemin : une bande par tronçon, toujours dans l'axe. */
export const flux = (p: V[], w: number, f = 180, k: Force['k'] = 'slope', step = 2): Force[] => { const A = side(p, -w), B = side(p, w), out: Force[] = []; for (let i = 0; i < p.length - 1; i += step) { const j = Math.min(p.length - 1, i + step), l = Math.hypot(p[j][0] - p[i][0], p[j][1] - p[i][1]); if (l < 1) continue; const poly: V[] = []; for (let m = i; m <= j; m++) poly.push(A[m]); for (let m = j; m >= i; m--) poly.push(B[m]); out.push({ k, f, dir: [(p[j][0] - p[i][0]) / l, (p[j][1] - p[i][1]) / l], poly }); } return out; };
/** Zone simple. */
export const cour = (z: V[] | [number, number, number, number], dir: V, f = 180, k: Force['k'] = 'slope'): Force => { const l = Math.hypot(...dir); return { k, f, dir: [dir[0] / l, dir[1] / l], ...(Array.isArray(z[0]) ? { poly: z as V[] } : { rect: z as [number, number, number, number] }) }; };
export const turbo = (z: V[] | [number, number, number, number], dir: V, f = 620) => cour(z, dir, f, 'boost');
/** Paroi le long d'un chemin. */
export const murs = (p: V[], m: Mat = 'rail', r = 5): Bar[] => p.slice(1).map((b, i) => ({ a: p[i], b, r, m }));
export const bloc = (p: V[], m: Mat = 'rail'): Solid => ({ p, m });
export const boing = (x: number, y: number, r = 17): Bump => ({ x, y, r, m: 'spring' });
export const eau = (g: Shape): Ground => ({ ...g, s: 'water' });
export const pont = (x: number, y: number, w: number, h: number): Ground => ({ s: 'grass', rect: [x, y, w, h], look: 'planks' });
export const saut = (a: V, b: V, r = 22): Pad => ({ a, b, r });
const UP: V = [0, -1], DOWN: V = [0, 1], LEFT: V = [-1, 0], RIGHT: V = [1, 0];
const rail = 'rail' as const;

/** Anneau de courant autour d'un point, de r0 à r1. sens : 1 dans le sens des aiguilles, -1 à l'inverse ; `dans` : part tirée vers le centre. */
export const vortex = (cx: number, cy: number, r0: number, r1: number, sens: 1 | -1, f = 170, dans = 0.12, n = 12, a0 = 0, a1 = 360): Force[] => Array.from({ length: n }, (_, i) => { const s = (a1 - a0) / n, A = a0 + i * s, m = ((A + s / 2) * Math.PI) / 180; return cour([...arc(cx, cy, r1, A, A + s, r1, 3), ...arc(cx, cy, r0, A + s, A, r0, 3)], [-Math.sin(m) * sens - Math.cos(m) * dans, Math.cos(m) * sens - Math.sin(m) * dans], f); });

/* Chemins réutilisés dans un même terrain. */
const S1 = curve([[180, 540], [180, 480], [108, 410], [110, 330], [240, 270], [252, 190], [180, 120], [110, 78]]);
const LACET = curve([[70, 532], [160, 534], [262, 520], [286, 440], [220, 392], [120, 372], [72, 300], [120, 236], [220, 218], [286, 156], [250, 82], [150, 72], [84, 74]], 6);
const BOB = curve([[84, 74], [170, 72], [262, 88], [284, 166], [220, 220], [120, 240], [74, 310], [96, 390], [180, 420], [264, 452], [270, 520]], 6);

export const TERRAINS4: Course[] = [
  // --- escargots
  { id: 'escargot', name: 'L’Escargot', theme: 'jardin', diff: 3, limit: 90, edge: rail, tip: 'Entre par la droite et laisse filer : la coquille fait tourner ta balle jusqu’au centre.',
    outline: [...arc(180, 186, 156, -180, 0), [336, 540], ...arc(300, 540, 36, 0, 90), ...arc(60, 540, 36, 90, 180)], tee: [150, 500, 160, 56], start: [262, 530], hole: [178, 196],
    bars: [...murs([...arc(150, 186, 126, 180, 0), [276, 330], [178, 311]]), ...murs(arc(180, 186, 96, 0, -180)), ...murs(arc(150, 186, 66, 180, 0)), ...murs(arc(180, 186, 36, 0, -180))],
    forces: [turbo([282, 240, 48, 90], UP, 800), ...flux(arc(180, 186, 126, 0, -180), 25, 300), ...flux(arc(150, 186, 96, 180, 0), 25, 220), ...flux(arc(180, 186, 66, 0, -180), 25, 120), ...flux(arc(150, 190, 34, 180, 30), 24, 60)] },
  { id: 'nautile', name: 'Le Nautile', theme: 'plage', diff: 3, limit: 90, edge: rail, tip: 'Tu pars du cœur de la coquille. Sors par la gauche, fais le grand tour, puis vise la plage.',
    outline: [...arc(180, 180, 156, -180, 0), [336, 440], ...arc(206, 446, 130, 0, 90), ...arc(74, 526, 50, 90, 180)], tee: [150, 150, 98, 84], start: [214, 196], hole: [104, 538],
    bars: [...murs([...arc(150, 180, 126, 180, 0)]), ...murs(arc(180, 180, 96, 0, -165))],
    forces: [...flux(arc(180, 180, 126, -178, -4), 25, 300), turbo([282, 190, 48, 90], DOWN, 700)], bumps: [boing(150, 400, 20)] },
  { id: 'yinyang', name: 'Le Yin et Yang', theme: 'chateau', diff: 3, limit: 85, edge: rail, tip: 'La grande vague au milieu te guide. Passe par le haut : le bord fait le reste.',
    outline: oval(180, 300, 156, 272, 40), tee: [46, 310, 52, 100], start: [74, 400], hole: [284, 424],
    bars: murs([...arc(180, 210, 70, -90, 90, 90), ...arc(180, 430, 70, -90, -270, 130)].slice(2)),
    forces: flux(arc(180, 300, 118, 190, 384, 232), 30, 210) },
  // --- flippers
  { id: 'tilt', name: 'Tilt', theme: 'usine', diff: 2, limit: 75, edge: rail, tip: 'Plus tu frappes fort, plus ça rebondit. Les bumpers relancent même une balle lente.',
    outline: [...arc(180, 180, 156, -180, 0), [336, 500], [270, 576], [90, 576], [24, 500]], tee: [104, 500, 152, 56], start: [180, 532], hole: [180, 74],
    bumps: [boing(108, 190, 20), boing(252, 190, 20), boing(180, 262, 22), boing(96, 330, 17), boing(264, 330, 17)] },
  { id: 'plinko', name: 'Le Plinko', theme: 'usine', diff: 3, limit: 80, tip: 'Le courant monte tout seul. Choisis ton couloir d’entrée, les plots décident du reste.',
    outline: rond(24, 24, 336, 576, 40), edge: rail, tee: [64, 506, 232, 50], start: [180, 534], hole: [102, 76], hole2: [258, 76],
    forces: [cour([30, 150, 300, 300], UP, 150)],
    bumps: [[74, 420], [145, 420], [215, 420], [286, 420], [110, 350], [180, 350], [250, 350], [74, 280], [145, 280], [215, 280], [286, 280], [110, 210], [180, 210], [250, 210]].map(([x, y]) => ({ x, y, r: 9, m: 'candy' as const })), bars: [{ a: [180, 30], b: [180, 118], r: 6, m: 'rail' }] },
  { id: 'arcade', name: 'La Salle d’arcade', theme: 'chateau', diff: 3, limit: 80, tip: 'Les deux triangles catapultent la balle en travers. Sers-t’en pour contourner le bumper central.',
    outline: [[110, 24], [250, 24], [336, 120], [336, 480], [250, 576], [110, 576], [24, 480], [24, 120]], edge: 'candy', tee: [116, 508, 128, 52], start: [180, 534], hole: [180, 78],
    solids: [{ p: [[24, 300], [96, 390], [24, 420]], m: 'spring' }, { p: [[336, 300], [264, 390], [336, 420]], m: 'spring' }], bumps: [boing(180, 300, 26), boing(100, 180, 15), boing(260, 180, 15)] },
  { id: 'grappe', name: 'La Grappe', theme: 'foret', diff: 3, limit: 80, edge: rail, tip: 'Une fois entrée dans la couronne de bumpers, la balle a du mal à en ressortir. C’est voulu.',
    outline: oval(180, 300, 156, 276, 40), tee: [116, 486, 128, 54], start: [180, 520], hole: [180, 180],
    bumps: [30, 90, 150, 210, 270, 330].map((a) => { const [p] = arc(180, 180, 84, a, a + 30); return boing(p[0], p[1], 16); }) },
  // --- autoroutes
  { id: 'autoroute', name: 'L’Autoroute', theme: 'desert', diff: 2, limit: 80, edge: rail, tip: 'Trois bandes d’accélération, un grand virage et une longue descente. Dose, la sortie arrive vite.',
    outline: [...arc(180, 180, 156, -180, 0), [336, 500], ...arc(296, 536, 40, 0, 90), ...arc(64, 536, 40, 90, 180)], tee: [40, 492, 110, 64], start: [96, 530], hole: [262, 524],
    solids: [bloc([...arc(180, 190, 22, -180, 0), [202, 576], [158, 576]])],
    forces: [turbo([28, 390, 126, 50], UP, 1000), turbo([28, 270, 126, 50], UP, 1000), ...flux(arc(180, 180, 90, -178, -2), 62, 320), turbo([206, 230, 126, 50], DOWN, 640), cour([206, 400, 126, 90], [-0.0, 1], 70)] },
  { id: 'periph', name: 'Le Périph’', theme: 'montagne', diff: 3, limit: 90, edge: rail, tip: 'La balle tourne autour de l’îlot. Quand elle ralentit, l’entrée du haut s’offre à elle.',
    outline: oval(180, 300, 156, 276, 44), tee: [122, 494, 116, 52], start: [180, 522], hole: [180, 330],
    bars: [...murs(arc(180, 320, 78, -54, 234, 150))],
    forces: [...flux(arc(180, 300, 118, 52, -62, 214), 32, 240), ...flux(arc(180, 300, 118, 128, 242, 214), 32, 240), cour([[126, 60], [234, 60], [212, 250], [148, 250]], DOWN, 110)] },
  { id: 'lacets', name: 'La Route des lacets', theme: 'montagne', diff: 4, limit: 100, edge: rail, tip: 'Trois lignes droites, deux épingles. Un tir plein gaz bien posé avale tout le parcours.',
    outline: tube(LACET, 42), tee: [64, 503, 96, 54], start: [104, 534], hole: [92, 74],
    forces: [turbo([172, 494, 56, 80], RIGHT, 900), ...flux(LACET.slice(12, 27), 38, 280), turbo([140, 332, 60, 84], LEFT, 800), ...flux(LACET.slice(33, 50), 38, 260), ...flux(LACET.slice(52, 68), 38, 170)] },
  // --- toboggans
  { id: 'toboggan', name: 'Le Toboggan', theme: 'plage', diff: 2, limit: 75, edge: rail, tip: 'Une petite poussée suffit : l’herbe t’emmène de virage en virage.',
    outline: tube(S1, 52), tee: [144, 480, 72, 66], start: [180, 522], hole: [112, 80], forces: flux(S1.slice(9, 48), 48, 170) },
  { id: 'bobsleigh', name: 'Le Bobsleigh', theme: 'neige', diff: 3, limit: 85, edge: rail, tip: 'Sur la glace, rien ne freine. Laisse les parois relevées tenir ta trajectoire.',
    outline: tube(BOB, 42), tee: [70, 44, 88, 60], start: [88, 74], hole: [268, 510],
    grounds: BOB.slice(9, 52).map((v) => ({ s: 'ice' as const, circle: [v[0], v[1], 60] as [number, number, number] })), forces: [...flux(BOB.slice(7, 20), 38, 240), ...flux(BOB.slice(24, 34), 38, 160), ...flux(BOB.slice(36, 56), 38, 160)] },
  { id: 'cascade', name: 'La Cascade', theme: 'foret', diff: 3, limit: 85, edge: rail, tip: 'Trois bassins, trois chutes. Laisse-toi tomber du bon côté à chaque marche.',
    outline: rond(24, 24, 336, 576, 60), tee: [90, 46, 180, 54], start: [180, 74], hole: [180, 520],
    bars: [...murs(curve([[24, 190], [90, 176], [170, 186], [226, 150]])), ...murs(curve([[336, 340], [270, 326], [190, 336], [134, 300]])), ...murs(curve([[24, 474], [70, 462], [116, 440]]))],
    forces: [cour([[230, 130], [332, 130], [332, 260], [250, 260]], [-0.35, 1], 260), cour([[28, 280], [130, 280], [120, 430], [28, 440]], [0.3, 1], 260), cour([[70, 200], [240, 200], [240, 280], [70, 280]], [-1, 0.12], 200)] },
  // --- catapultes
  { id: 'catapulte', name: 'La Catapulte', theme: 'plage', diff: 2, limit: 80, tip: 'Roule sur une plaque et ta balle s’envole par-dessus la rivière. Chaque plaque a son point de chute.',
    outline: rond(24, 24, 336, 576, 50), edge: rail, tee: [90, 498, 180, 56], start: [180, 530], hole: [262, 84],
    grounds: [eau({ rect: [20, 230, 320, 120] })], pads: [saut([80, 392], [80, 160], 26), saut([180, 392], [180, 180], 26), saut([280, 392], [280, 184], 26)],
    bars: [...murs([[28, 356], [332, 356]], 'wood', 6), ...murs([[130, 420], [130, 362]], 'rail', 5), ...murs([[230, 420], [230, 362]], 'rail', 5), ...murs([[130, 196], [130, 90]], 'rail', 6)] },
  { id: 'trebuchet', name: 'Le Trébuchet', theme: 'chateau', diff: 3, limit: 90, tip: 'Deux envols à la suite. Garde de l’élan au premier atterrissage pour rouler jusqu’au second.',
    outline: rond(24, 24, 336, 576, 44), edge: rail, tee: [46, 494, 130, 60], start: [104, 528], hole: [112, 72],
    grounds: [eau({ rect: [0, 0, 360, 600] }), { s: 'grass', poly: rond(20, 400, 214, 580, 40) }, { s: 'grass', poly: rond(196, 210, 346, 410, 44) }, { s: 'grass', poly: rond(20, 16, 250, 170, 44) }],
    pads: [saut([170, 424], [240, 366], 26), saut([306, 234], [190, 128], 28)],
    bars: [...murs([[26, 404], [138, 404]], 'rail', 5), ...murs([[206, 440], [206, 520]], 'rail', 5), ...murs(arc(300, 370, 38, 0, 90), 'rail', 5)], forces: flux(curve([[256, 352], [292, 316], [288, 256]]), 24, 110) },
  { id: 'tremplin', name: 'Le Tremplin', theme: 'montagne', diff: 3, limit: 85, edge: rail, tip: 'Le détour par la droite est sûr. Le tremplin, lui, saute la falaise d’un seul coup.',
    outline: rond(24, 24, 336, 576, 56), tee: [70, 498, 160, 54], start: [130, 528], hole: [110, 90],
    solids: [bloc([[24, 220], ...arc(230, 254, 34, -90, 90), [24, 288]], 'stone')], pads: [saut([96, 326], [110, 176], 24)],
    forces: [...flux(curve([[300, 400], [302, 300], [296, 200], [230, 120]]), 32, 210)], bumps: [boing(210, 430, 17)] },
  { id: 'puces', name: 'Le Saut de puce', theme: 'jardin', diff: 3, limit: 85, tip: 'Une petite forteresse, trois tremplins autour. Celui du milieu tombe pile dedans.',
    outline: [[100, 24], [260, 24], [336, 140], [336, 460], [260, 576], [100, 576], [24, 460], [24, 140]], edge: 'candy', tee: [116, 506, 128, 50], start: [180, 532], hole: [180, 176],
    bars: murs(arc(180, 176, 74, 130, 410)), pads: [saut([150, 390], [212, 228], 20), saut([76, 300], [150, 90], 22), saut([284, 300], [210, 90], 22)] },
  // --- slaloms
  { id: 'slalom', name: 'Le Slalom', theme: 'neige', diff: 3, limit: 80, tip: 'Chaque pan incliné renvoie vers le suivant. Trouve l’angle, la balle fait la descente seule.',
    outline: rond(40, 24, 320, 576, 40), edge: rail, tee: [90, 506, 180, 48], start: [180, 532], hole: [180, 72],
    solids: [{ p: [[40, 360], [130, 420], [40, 470]], m: 'candy' }, { p: [[320, 250], [220, 320], [320, 380]], m: 'candy' }, { p: [[40, 140], [140, 210], [40, 270]], m: 'candy' }] },
  { id: 'kaleido', name: 'Le Kaléidoscope', theme: 'iles', diff: 4, limit: 85, tip: 'Un hexagone de miroirs. La ligne directe est fermée, presque toutes les autres sont ouvertes.',
    outline: [[180, 24], [336, 130], [336, 470], [180, 576], [24, 470], [24, 130]], edge: 'candy', tee: [112, 462, 136, 56], start: [180, 506], hole: [180, 100],
    solids: [{ p: [[180, 238], [222, 300], [180, 362], [138, 300]], m: 'candy' }], bars: [{ a: [96, 204], b: [140, 160], r: 5, m: 'candy' }, { a: [264, 204], b: [220, 160], r: 5, m: 'candy' }] },
  { id: 'vague', name: 'La Vague', theme: 'plage', diff: 3, limit: 80, edge: rail, tip: 'Les deux bords ondulent. Au milieu, un fil d’herbe droit comme une flèche.',
    outline: [...curve([[84, 24], [40, 100], [110, 180], [40, 270], [110, 360], [40, 450], [70, 540], [110, 576]]).reverse(), ...curve([[250, 24], [320, 90], [250, 180], [320, 270], [250, 360], [320, 450], [290, 540], [250, 576]])], tee: [92, 500, 176, 52], start: [180, 530], hole: [180, 70], bumps: [boing(180, 315, 19), boing(180, 180, 14)] },
  // --- entonnoirs
  { id: 'cone', name: 'L’Entonnoir géant', theme: 'desert', diff: 1, limit: 70, edge: rail, tip: 'Tout converge vers le haut. Plus tu pars fort, plus la course contre les parois est belle.',
    outline: [...arc(180, 72, 48, -170, -10), [336, 440], [336, 540], ...arc(300, 540, 36, 0, 90), ...arc(60, 540, 36, 90, 180), [24, 440]], tee: [60, 496, 240, 58], start: [180, 530], hole: [180, 74],
    forces: [cour([[40, 390], [150, 390], [150, 180], [104, 180]], [0.42, -1], 170), cour([[320, 390], [210, 390], [210, 180], [256, 180]], [-0.42, -1], 170)], bumps: [boing(180, 300, 24), boing(110, 430, 13), boing(250, 430, 13)] },
  { id: 'parabole', name: 'La Parabole', theme: 'montagne', diff: 3, limit: 75, edge: 'candy', tip: 'Un tir bien droit rebondit sur le grand miroir et file au foyer. Le trou est exactement là.',
    outline: [...Array.from({ length: 21 }, (_, i) => { const x = 24 + i * 15.6; return [q(x), q(34 + (x - 180) ** 2 / 336)] as V; }), [336, 540], ...arc(300, 540, 36, 0, 90), ...arc(60, 540, 36, 90, 180)], tee: [40, 480, 280, 70], start: [96, 520], hole: [180, 118],
    bars: murs(arc(180, 100, 74, 40, 140), 'rail', 6) },
  { id: 'evier', name: 'La Grande cuve', theme: 'usine', diff: 2, limit: 75, edge: rail, tip: 'Peu importe d’où tu arrives, la cuve ramène tout au centre. À toi de doser la vitesse.',
    outline: [...arc(180, 200, 156, 118, 422), [254, 520], ...arc(214, 536, 40, 0, 90), ...arc(146, 536, 40, 90, 180), [106, 520]], tee: [118, 488, 124, 64], start: [180, 530], hole: [180, 200],
    forces: vortex(180, 200, 58, 150, 1, 140, 1.4, 12), bumps: [boing(180, 290, 15), boing(100, 160, 13), boing(260, 160, 13)] },
  // --- doubles chemins
  { id: 'embranchement', name: 'L’Embranchement', theme: 'jardin', diff: 3, limit: 85, edge: rail, tip: 'À gauche, la grande courbe tranquille. À droite, une passerelle turbo au-dessus de l’eau.',
    outline: rond(24, 24, 336, 576, 60), tee: [100, 500, 160, 54], start: [180, 530], hole: [262, 90],
    grounds: [eau({ poly: rond(158, 160, 400, 420, 50) }), pont(246, 150, 46, 290)], forces: [turbo([246, 330, 46, 80], UP, 460), ...flux(curve([[92, 420], [74, 320], [80, 200], [130, 110], [200, 86]]), 46, 150)] },
  { id: 'tunnel', name: 'Le Tunnel', theme: 'montagne', diff: 3, limit: 85, edge: rail, tip: 'Tout droit sous la montagne si ton tir est net. Sinon, le sentier fait le tour.',
    outline: rond(24, 24, 336, 576, 70), tee: [90, 500, 180, 54], start: [180, 530], hole: [180, 84],
    solids: [bloc([...arc(152, 300, 56, 90, 270, 130)], 'stone'), bloc([...arc(208, 300, 56, 270, 450, 130)], 'stone')], forces: [turbo([157, 330, 46, 70], UP, 420), ...flux(arc(180, 300, 128, 130, 215, 190), 26, 170), ...flux(arc(180, 300, 128, 50, -35, 190), 26, 170)] },
  { id: 'digue', name: 'La Digue', theme: 'plage', diff: 3, limit: 85, edge: rail, tip: 'Fais le tour du lagon par la digue, ou décolle du ponton pour le traverser.',
    outline: oval(180, 300, 156, 276, 44), tee: [120, 490, 120, 54], start: [180, 520], hole: [226, 112],
    grounds: [eau({ poly: oval(180, 300, 92, 130, 28) }), pont(158, 370, 44, 80)], pads: [saut([180, 392], [180, 142], 22)], forces: [...flux(arc(180, 300, 124, 145, 215, 218), 28, 190), ...flux(arc(180, 300, 124, 35, -35, 218), 28, 190)] },
  // --- tourbillons
  { id: 'tourbillon', name: 'Le Tourbillon', theme: 'iles', diff: 2, limit: 75, edge: rail, tip: 'Entre dans le courant sur le bord : il t’enroule autour du trou en resserrant son étreinte.',
    outline: [...arc(180, 190, 156, 125, 415), [270, 520], ...arc(230, 536, 40, 0, 90), ...arc(130, 536, 40, 90, 180), [90, 520]], tee: [106, 484, 148, 66], start: [180, 526], hole: [180, 190], forces: vortex(180, 190, 52, 146, 1, 190, 0.75, 16) },
  { id: 'cyclone', name: 'Les Deux cyclones', theme: 'volcan', diff: 4, limit: 90, edge: rail, tip: 'Le premier te lance dans le second. Ils tournent en sens contraire, comme deux engrenages.',
    outline: [...arc(180, 176, 152, 140, 400), ...arc(180, 424, 152, -40, 220)], tee: [130, 470, 96, 68], start: [200, 518], hole: [180, 164],
    forces: [...vortex(180, 390, 40, 104, -1, 210, -0.3, 14, -90, 90), ...vortex(180, 164, 46, 122, 1, 190, 0.8, 16)], bumps: [{ x: 180, y: 390, r: 24, m: 'rubber' }] },
  { id: 'maelstrom', name: 'Le Maelström', theme: 'plage', diff: 4, limit: 95, edge: rail, tip: 'Un courant circulaire autour d’une île. Quitte la ronde devant l’une des trois passerelles.',
    outline: oval(180, 300, 156, 276, 44), tee: [120, 492, 120, 52], start: [180, 520], hole: [180, 290],
    grounds: [eau({ poly: oval(180, 290, 96, 124, 30) }), { s: 'grass', poly: oval(180, 290, 54, 74, 24) }, pont(150, 350, 60, 80), pont(84, 262, 60, 56), pont(216, 262, 60, 56)],
    forces: [...flux(arc(180, 300, 126, 50, 14, 220), 26, 190), ...flux(arc(180, 300, 126, -16, -164, 220), 26, 210), ...flux(arc(180, 300, 126, 194, 166, 220), 26, 190)] },
  // --- grands boulevards
  { id: 'boulevard', name: 'Le Grand boulevard', theme: 'chateau', diff: 1, limit: 70, edge: rail, tip: 'Rien sur la route, ou presque. Tire de toutes tes forces.',
    outline: rond(24, 24, 336, 576, 110), tee: [96, 494, 168, 58], start: [180, 528], hole: [180, 80], forces: [turbo([150, 330, 60, 60], UP, 420)], bumps: [boing(90, 230, 20), boing(270, 230, 20)] },
  { id: 'stade', name: 'Le Stade', theme: 'foret', diff: 3, limit: 75, edge: 'candy', tip: 'Dans cet ovale, une balle partie d’un foyer revient toujours vers l’autre. Vise le bord, pas le trou.',
    outline: oval(180, 300, 156, 276, 60), tee: [112, 478, 136, 56], start: [180, 526], hole: [180, 74], solids: [bloc(oval(180, 280, 74, 26, 24), 'candy')] },
  { id: 'comete', name: 'La Comète', theme: 'volcan', diff: 2, limit: 75, edge: rail, tip: 'La traînée turbo te propulse vers la grande boucle. La vitesse colle la balle au bord.',
    outline: [...arc(214, 150, 122, -200, 60), [150, 470], [140, 540], ...arc(100, 536, 40, 0, 90), ...arc(64, 536, 40, 90, 180), [24, 440]], tee: [36, 484, 92, 66], start: [82, 526], hole: [226, 156],
    forces: [turbo([[40, 400], [120, 440], [190, 300], [100, 260]], [0.36, -1], 560), ...flux(arc(214, 150, 94, -180, 40), 26, 230)] },
  // --- silhouettes
  { id: 'croissant', name: 'Le Croissant', theme: 'neige', diff: 3, limit: 80, edge: rail, tip: 'Colle ta balle au bord extérieur : il la porte d’une pointe à l’autre.',
    outline: [[336, 576], ...arc(300, 300, 276, 90, 265), ...arc(330, 300, 178, 258, 118, 210), [336, 478]], tee: [230, 498, 96, 54], start: [278, 526], hole: [262, 60], forces: flux(arc(312, 300, 222, 112, 248, 240), 38, 200) },
  { id: 'coeur', name: 'Le Cœur', theme: 'jardin', diff: 2, limit: 75, edge: rail, tip: 'Deux lobes, deux bumpers, un seul trou. Le creux du haut partage les trajectoires.',
    outline: [...arc(102, 122, 78, 160, 330), [180, 128], ...arc(258, 122, 78, 210, 380), [300, 300], [226, 540], ...arc(180, 536, 40, 20, 160), [60, 300]], tee: [146, 464, 68, 72], start: [180, 512], hole: [98, 112], bumps: [boing(262, 116, 22), boing(180, 270, 19)], forces: [...flux(arc(258, 122, 58, 60, -160), 18, 200, 'slope', 3)] },
  { id: 'trefle', name: 'Le Trèfle', theme: 'foret', diff: 3, limit: 80, edge: rail, tip: 'Trois feuilles rondes. Chacune renvoie la balle vers les deux autres.',
    outline: [...arc(180, 116, 92, 160, 380), ...arc(244, 288, 92, -52, 100), [214, 540], ...arc(180, 540, 36, 20, 160), ...arc(116, 288, 92, 80, 232)], tee: [156, 456, 48, 96], start: [180, 520], hole: [180, 106], bumps: [boing(180, 250, 21), { x: 92, y: 300, r: 13, m: 'candy' }, { x: 268, y: 300, r: 13, m: 'candy' }] },
];
