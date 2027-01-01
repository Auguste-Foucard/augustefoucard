import type { Bar, Course, V } from './course.ts';
import { arc, boing, cour, curve, eau, oval, pont, tube } from './terrains4.ts';

/**
 * Onzième série : Les Dunes d'Arabie. Six terrains aux silhouettes découpées : les creux des murs laissent voir palmiers, oasis et lanternes.
 * Uniquement des éléments déjà connus (murs, sable, eau, ponts, flèches, herses, passages, boules). Du plus court au plus long.
 */
const UP: V = [0, -1];
const rail = 'rail' as const;
const q = (x: number) => Math.round(x * 10) / 10;

/** Labyrinthe : chaque case est reliée à celles que les chemins lui donnent ; partout ailleurs, un mur. Les cases absentes restent hors du terrain. */
const X0 = 24, Y0 = 24, CW = 62.4, CH = 61.3, COLS = 5, ROWS = 9;
function dedale(chemins: string[], dehors: string[]): Bar[] {
  const lien = new Set<string>(); for (const c of chemins) { const l = c.split(' '); for (let i = 1; i < l.length; i++) { lien.add(l[i - 1] + l[i]); lien.add(l[i] + l[i - 1]); } }
  const out: Bar[] = [], vide = (r: number, c: number) => r < 0 || c < 0 || r >= ROWS || c >= COLS || dehors.includes(`${r}${c}`), suite = (n: number, mur: (i: number) => boolean, seg: (i: number, j: number) => [V, V]) => { for (let i = 0; i < n; i++) { if (!mur(i)) continue; let j = i; while (j < n && mur(j)) j++; const [a, b] = seg(i, j); out.push({ a, b, r: 4, m: rail }); i = j; } };
  for (let r = 1; r < ROWS; r++) suite(COLS, (c) => !vide(r, c) && !vide(r - 1, c) && !lien.has(`${r}${c}${r - 1}${c}`), (i, j) => [[q(X0 + i * CW), q(Y0 + r * CH)], [q(X0 + j * CW), q(Y0 + r * CH)]]);
  for (let c = 1; c < COLS; c++) suite(ROWS, (r) => !vide(r, c) && !vide(r, c - 1) && !lien.has(`${r}${c}${r}${c - 1}`), (i, j) => [[q(X0 + c * CW), q(Y0 + i * CH)], [q(X0 + c * CW), q(Y0 + j * CH)]]);
  return out;
}
const cx = (c: number) => q(X0 + (c + 0.5) * CW), cy = (r: number) => q(Y0 + (r + 0.5) * CH);

const ROUTE: V[] = [[74, 530], [236, 530], ...arc(236, 462, 68, 80, -80, 68, 9), [130, 394], ...arc(130, 326, 62, 100, 260, 68, 9), [236, 258], ...arc(236, 190, 62, 80, -80, 68, 9), [70, 122]];
/** Croissant de dune, tourné vers le haut. */
const croissant = (x: number, y: number, r: number, k = 1): V[] => [...arc(x, y, r, 200, 340, r * 0.9, 12), ...arc(x + 6 * k, y + r * 0.42, r * 0.92, 335, 205, r * 0.72, 12)];

export const TERRAINS10: Course[] = [
  { id: 'a-oasis', name: 'L’Oasis', theme: 'desert', diff: 2, limit: 75, edge: rail, tip: 'Contourne le bassin par la droite, ou tente le passage étroit de gauche : le pan coupé renvoie vers le trou.',
    outline: [[100, 24], [276, 24], ...arc(276, 84, 60, -90, 0).slice(1), [336, 150], ...arc(300, 150, 36, 0, 90).slice(1), [258, 186], ...arc(258, 300, 62, 265, 95, 114, 10), [300, 414], ...arc(300, 450, 36, -90, 0).slice(1), [336, 520], ...arc(280, 520, 56, 0, 90).slice(1), [110, 576], ...arc(110, 490, 86, 90, 180).slice(1), [24, 100]],
    tee: [214, 474, 92, 56], start: [262, 504], hole: [276, 96], grounds: [eau({ poly: oval(108, 306, 36, 62, 22) })], bumps: [boing(166, 132, 15)] },
  { id: 'a-dunes', name: 'Les Dunes éternelles', theme: 'desert', diff: 3, limit: 90, edge: rail, tip: 'Les croissants de sable freinent tout. Les flèches t’aident à passer de l’un à l’autre.',
    outline: [...curve([[92, 24], [240, 24], [306, 62], [322, 140], [286, 222], [284, 300], [330, 380], [334, 480], [292, 556], [220, 576], [110, 576], [44, 548], [26, 470], [66, 388], [72, 306], [30, 226], [26, 120], [92, 24]], 5).slice(0, -1)],
    tee: [124, 504, 112, 50], start: [180, 530], hole: [244, 92], bars: [{ a: [168, 262], b: [285, 244], r: 5, m: rail }],
    grounds: [{ s: 'sand', poly: croissant(128, 452, 58) }, { s: 'sand', poly: croissant(214, 350, 56, -1) }, { s: 'sand', poly: croissant(226, 178, 52) }],
    forces: [cour([76, 212, 76, 60], UP)], bumps: [boing(108, 112, 15)] },
  { id: 'a-palais', name: 'Le Palais des sables', theme: 'desert', diff: 3, limit: 130, size: [360, 600], tip: 'Traverse la cour, contourne le bassin et entre dans la salle du trône quand la herse se lève.',
    outline: [[140, 206], ...arc(180, 118, 94, 118, 422, 94, 26), [220, 206], [300, 206], [336, 242], [336, 372], [300, 408], [222, 408], [222, 448], [284, 448], [284, 576], [76, 576], [76, 448], [138, 448], [138, 408], [60, 408], [24, 372], [24, 242], [60, 206]],
    tee: [94, 494, 172, 62], start: [180, 530], hole: [180, 84], grounds: [eau({ poly: oval(180, 312, 44, 44, 20) }), { s: 'sand', poly: [[24, 300], [66, 300], [66, 408], [60, 408], [24, 372]] }, { s: 'sand', poly: [[336, 300], [294, 300], [294, 408], [300, 408], [336, 372]] }],
    movers: [{ k: 'gate', a: [144, 206], b: [216, 206], r: 5, period: 4, open: 2.4 }], bumps: [boing(84, 254, 14), boing(276, 254, 14)] },
  { id: 'a-caravanes', name: 'La Route des caravanes', theme: 'desert', diff: 3, limit: 150, size: [360, 600], edge: rail, tip: 'Laisse passer les caravanes, évite les langues de sable et dose chaque ligne droite : les virages ne pardonnent pas.',
    outline: tube(ROUTE, 39), tee: [58, 506, 76, 48], start: [88, 530], hole: [84, 122],
    grounds: [{ s: 'sand', rect: [150, 491, 46, 44] }, { s: 'sand', rect: [150, 389, 46, 46] }, { s: 'sand', rect: [150, 219, 46, 42] }],
    movers: [{ k: 'slide', a: [222, 372], b: [222, 394], r: 7, move: [0, 24], period: 3.2 }, { k: 'slide', a: [136, 236], b: [136, 258], r: 7, move: [0, 24], period: 2.8, phase: 0.4 }, { k: 'slide', a: [158, 100], b: [158, 122], r: 7, move: [0, 24], period: 3 }] },
  { id: 'a-cite', name: 'La Cité oubliée', theme: 'desert', diff: 4, limit: 160, size: [360, 600], edge: 'stone', tip: 'Le pont, puis les ruines, puis le temple, dont l’entrée est à gauche. Le passage violet mène presque au but, si tu l’atteins.',
    outline: [[92, 24], [268, 24], [268, 66], [336, 66], [336, 268], [292, 268], [292, 330], [336, 330], [336, 576], [24, 576], [24, 404], [68, 404], [68, 342], [24, 342], [24, 66], [92, 66]],
    tee: [222, 500, 94, 56], start: [270, 530], hole: [184, 112],
    grounds: [eau({ rect: [24, 404, 312, 56] }), pont(84, 396, 62, 72), { s: 'sand', rect: [292, 330, 44, 74] }, { s: 'sand', rect: [24, 262, 44, 80] }],
    solids: [[[168, 514], [194, 514], [194, 576], [168, 576]], [[150, 330], [240, 330], [240, 352], [150, 352]], [[24, 226], [214, 226], [214, 248], [24, 248]], [[124, 160], [236, 160], [236, 178], [124, 178]], [[124, 122], [142, 122], [142, 178], [124, 178]], [[218, 24], [236, 24], [236, 178], [218, 178]]].map((p) => ({ p: p as V[], m: 'stone' as const })),
    bumps: [{ x: 268, y: 296, r: 13, m: 'stone' }, { x: 96, y: 296, r: 12, m: 'stone' }, boing(286, 120, 14), boing(70, 110, 13)], portals: [{ a: [48, 500], b: [62, 196], r: 13 }] },
  { id: 'a-labyrinthe', name: 'Le Labyrinthe du sultan', theme: 'desert', diff: 5, limit: 200, size: [360, 600], edge: rail, tip: 'La chambre du sultan est au centre, mais le chemin en fait tout le tour. Méfie-toi des impasses et avance par petits tirs sûrs.',
    outline: [[24 + CW, 24], [336, 24], [336, q(24 + 8 * CH)], [q(336 - CW), q(24 + 8 * CH)], [q(336 - CW), 576], [24, 576], [24, q(24 + CH)], [24 + CW, q(24 + CH)]].map(([x, y]) => [q(x), y] as V),
    tee: [34, 530, 104, 36], start: [56, 548], hole: [cx(2), cy(4)],
    bars: dedale(['80 81 82 83 73 74 64 54 44 34 24 14 04 03 02 01 11 21 20 30 40 50 60 61 62 52 42', '10 20', '21 22 12', '14 13 23', '80 70 71 72', '64 63 53 43 33 32 31 41 51'], ['00', '84']) },
];
