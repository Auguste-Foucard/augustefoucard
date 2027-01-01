import type { Course, V } from './course.ts';
import { arc, boing, cour, curve, flux, murs, rond, tube, turbo, vortex } from './terrains4.ts';

/** Dixième série : boules qui relancent et flèches. La balle prend de la vitesse, tourne, tape, repart : jamais de coup pour rien. */
const UP: V = [0, -1], DOWN: V = [0, 1];
const rail = 'rail' as const;
const SERPENTIN = curve([[76, 520], [78, 420], [170, 356], [276, 300], [282, 196], [190, 130], [86, 84]], 6);
/** Fleur à six pétales, étirée en hauteur. */
const fleur = (k: number): V[] => Array.from({ length: 60 }, (_, i) => { const a = (i * Math.PI) / 30, r = (142 - 17 * Math.cos(6 * a)) * k; return [Math.round((180 + r * Math.cos(a)) * 10) / 10, Math.round((300 + 1.76 * r * Math.sin(a)) * 10) / 10]; });
const PISTE: V[] = [...arc(180, 424, 118, 128, 180), ...arc(180, 180, 118, 180, 360), ...arc(180, 424, 118, 0, 52)];

export const TERRAINS9: Course[] = [
  { id: 'canon', name: 'Le Canon', theme: 'usine', diff: 2, limit: 75, edge: rail, tip: 'Le couloir lance ta balle, la voûte la fait tourner. Dose bien : elle retombe au milieu des boules.',
    outline: [...arc(180, 180, 156, 180, 360), [336, 576], [24, 576]], tee: [290, 472, 36, 90], start: [308, 536], hole: [84, 520], bars: murs([[276, 200], [276, 576]]),
    forces: [turbo([281, 300, 55, 110], UP, 520), ...flux(arc(180, 180, 126, -20, -150), 30, 190)], bumps: [boing(176, 258, 20), boing(104, 334, 17), boing(212, 372, 17), boing(140, 440, 17)] },
  { id: 'carrousel', name: 'Le Carrousel', theme: 'jardin', diff: 3, limit: 80, edge: rail, tip: 'Laisse-toi porter par la piste et entre par le haut, ou passe directement par la porte du bas.',
    outline: [...arc(180, 180, 156, 180, 360), ...arc(180, 420, 156, 0, 180)], tee: [134, 512, 92, 44], start: [180, 536], hole: [180, 206],
    bars: [...murs([...arc(180, 180, 78, -52, 0), ...arc(180, 420, 78, 0, 58)]), ...murs([...arc(180, 420, 78, 122, 180), ...arc(180, 180, 78, 180, 232)])], forces: flux(PISTE, 38, 180), bumps: [boing(180, 410, 19), boing(140, 306, 15), boing(220, 306, 15)] },
  { id: 'deux-toupies', name: 'Les Deux Toupies', theme: 'neige', diff: 2, limit: 75, edge: rail, tip: 'Entre les deux toupies, tout pousse vers le trou. Sur les côtés, tout te ramène.',
    outline: rond(24, 24, 336, 576, 60), tee: [110, 496, 140, 50], start: [180, 524], hole: [180, 84], bumps: [boing(102, 300, 24), boing(258, 300, 24), boing(180, 158, 15)], forces: [...vortex(102, 300, 34, 76, -1, 190, 0.1), ...vortex(258, 300, 34, 76, 1, 190, 0.1)] },
  { id: 'serpentin', name: 'Le Serpentin', theme: 'foret', diff: 3, limit: 85, edge: rail, tip: 'Les flèches prennent le virage avec toi. Frôle les boules : elles te renvoient dans le bon sens.',
    outline: tube(SERPENTIN, 48), tee: [50, 470, 52, 66], start: [76, 516], hole: [88, 86], forces: [...flux(SERPENTIN.slice(8, 18), 48, 190), ...flux(SERPENTIN.slice(22, 31), 48, 190)], bumps: [boing(138, 378, 13), boing(284, 252, 13), boing(176, 124, 13)] },
  { id: 'jackpot', name: 'Le Jackpot', theme: 'chateau', diff: 2, limit: 75, tip: 'À gauche ou à droite, ça monte. Au milieu, ça redescend. Trois boules gardent le gros lot.',
    outline: rond(24, 24, 336, 576, 34), tee: [110, 500, 140, 50], start: [180, 528], hole: [180, 80], bars: [...murs([[126, 214], [126, 400]]), ...murs([[234, 214], [234, 400]])],
    forces: [turbo([24, 230, 97, 150], UP, 260), turbo([239, 230, 97, 150], UP, 260), cour([131, 230, 98, 150], DOWN, 170)], bumps: [boing(180, 150, 18), boing(106, 130, 16), boing(254, 130, 16), boing(70, 440, 15), boing(290, 440, 15)] },
  { id: 'fleur', name: 'La Fleur', theme: 'jardin', diff: 3, limit: 80, edge: rail, tip: 'Chaque pétale te ramène vers le cœur. Passe entre deux boules, et c’est gagné.',
    outline: fleur(1), tee: [146, 478, 68, 48], start: [180, 512], hole: [180, 250], bumps: [30, 90, 150, 210, 270, 330].map((d) => boing(Math.round(180 + 74 * Math.cos((d * Math.PI) / 180)), Math.round(270 + 100 * Math.sin((d * Math.PI) / 180)), 15)),
    // Un petit courant par pétale, tourné vers le cœur ; celui du départ reste libre.
    forces: [30, 150, 210, 270, 330].map((d) => { const a = (d * Math.PI) / 180, w = Math.PI / 7.5; return cour([[-1, 158], [0, 164], [1, 158], [1, 104], [0, 100], [-1, 104]].map(([i, r]) => [Math.round(180 + r * Math.cos(a + i * w)), Math.round(300 + 1.76 * r * Math.sin(a + i * w))] as V), [-Math.cos(a), -1.2 * Math.sin(a)], 170); }) },
  { id: 'yoyo', name: 'Le Yoyo', theme: 'plage', diff: 2, limit: 75, edge: rail, tip: 'L’allée centrale t’envoie sur la grosse boule. Vise un peu à côté pour filer derrière elle.',
    outline: rond(24, 24, 336, 576, 90), tee: [120, 500, 120, 48], start: [180, 528], hole: [180, 76], forces: [cour([136, 220, 88, 210], UP, 230), cour([24, 220, 64, 210], DOWN, 150), cour([272, 220, 64, 210], DOWN, 150)],
    bars: [...murs([[112, 220], [112, 430]]), ...murs([[248, 220], [248, 430]])], bumps: [boing(180, 150, 24), boing(84, 150, 16), boing(276, 150, 16)] },
  { id: 'grande-roue', name: 'La Grande Roue', theme: 'desert', diff: 3, limit: 80, edge: rail, tip: 'La roue tourne toujours dans le même sens. Lance-toi dedans, puis plonge entre deux nacelles.',
    outline: [...arc(180, 196, 156, 140, 400), [336, 400], [336, 540], [300, 576], [60, 576], [24, 540], [24, 400]], tee: [110, 500, 140, 50], start: [180, 530], hole: [180, 196],
    forces: vortex(180, 196, 104, 156, 1, 150, 0.12, 13, 125, 415), bumps: [30, 90, 150, 210, 270, 330].map((d) => boing(Math.round(180 + 84 * Math.cos((d * Math.PI) / 180)), Math.round(196 + 84 * Math.sin((d * Math.PI) / 180)), 15)) },
];
