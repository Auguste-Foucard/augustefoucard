import type { Course, V } from './course.ts';
import { arc, bloc, boing, cour, curve, eau, flux, murs, oval, pont, rond, turbo } from './terrains4.ts';

/**
 * Anciens parcours revus : mêmes noms, mêmes records, mais plus de coins morts ni de passages punitifs.
 * D'abord un arrondi commun des angles, où la balle glisse au lieu de se coincer ; puis des retouches propres aux terrains qui frustraient, d'après les mesures
 * (balle de départ, tireur moyen) : moins d'eau, passages plus larges, courants qui emmènent la balle dans les couloirs.
 */
const q = (x: number) => Math.round(x * 10) / 10;
/** Remplace chaque angle saillant par une courbe d'au plus `r` de retrait, moins si elle empiétait sur une zone de départ. Les angles rentrants restent nets. */
export function arrondir(p: V[], r = 46, tees: readonly (readonly [number, number, number, number])[] = []): V[] {
  const libre = (l: V[]) => l.every(([x, y]) => tees.every(([a, b, w, h]) => { const dx = Math.max(a - x, 0, x - a - w), dy = Math.max(b - y, 0, y - b - h); return dx * dx + dy * dy > 72; }));
  let area = 0; p.forEach(([x, y], i) => { const [X, Y] = p[(i + 1) % p.length]; area += x * Y - X * y; }); const s = area > 0 ? 1 : -1;
  return p.flatMap((b, i): V[] => {
    const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length], l = Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2), m = Math.sqrt((c[0] - b[0]) ** 2 + (c[1] - b[1]) ** 2), u: V = [(a[0] - b[0]) / l, (a[1] - b[1]) / l], w: V = [(c[0] - b[0]) / m, (c[1] - b[1]) / m];
    const turn = (w[0] * u[1] - w[1] * u[0]) * s, max = Math.min(r, l * 0.47, m * 0.47); if (turn < 0.3) return [b];
    for (let d = max; d >= 8; d -= 2) { const l = Array.from({ length: 7 }, (_, k): V => { const t = k / 6, A = (1 - t) ** 2 * d, B = t * t * d; return [q(b[0] + u[0] * A + w[0] * B), q(b[1] + u[1] * A + w[1] * B)]; }); if (libre(l)) return l; }
    return [b];
  });
}
const UP: V = [0, -1];
const REVUS: Record<string, Partial<Course>> = {
  maree: { grounds: [eau({ poly: oval(186, 296, 88, 112) }), { s: 'grass', poly: [[103.7, 431.6], [152.3, 450.4], [260.3, 171.4], [211.7, 152.6]], look: 'planks' }], bumps: [boing(300, 210, 14), boing(52, 150, 14)] },
  chenes: { grounds: [{ s: 'mud', circle: [52, 290, 26] }], bumps: [{ x: 100, y: 430, r: 24 }, { x: 252, y: 404, r: 26 }, { x: 146, y: 290, r: 22 }, { x: 270, y: 262, r: 24 }, { x: 92, y: 170, r: 20 }] },
  lac: { grounds: [{ s: 'ice', rect: [22, 22, 316, 470] }, { s: 'grass', circle: [180, 104, 56] }, { s: 'water', circle: [76, 262, 20] }, { s: 'water', circle: [284, 352, 20] }] },
  archipel: { grounds: [
    { s: 'water', rect: [0, 0, 360, 600] }, { s: 'grass', poly: [[70, 466], [290, 466], [316, 500], [304, 566], [56, 566], [44, 500]] }, { s: 'grass', poly: [[34, 236], [104, 220], [128, 262], [124, 362], [92, 390], [34, 372]] }, { s: 'grass', poly: [[50, 234], [98, 226], [98, 160], [50, 160]], look: 'planks' },
    { s: 'grass', poly: [[46, 56], [80, 34], [292, 34], [320, 62], [316, 146], [286, 172], [60, 172], [40, 142]] }, { s: 'grass', rect: [146, 340, 52, 130], look: 'planks' }, { s: 'grass', rect: [198, 168, 52, 130], look: 'planks' }, { s: 'grass', poly: [[138, 290], [220, 272], [264, 310], [252, 366], [180, 384], [134, 350]] }], bars: [...murs([[70, 466], [44, 500], [56, 566], [304, 566], [316, 500], [290, 466]]), ...murs([[40, 142], [46, 56], [80, 34], [292, 34], [320, 62], [316, 146], [286, 172], [252, 172]]), ...murs([[34, 236], [34, 372], [92, 390], [124, 362]]), ...murs([[144, 380], [144, 466], [70, 466]]), ...murs([[200, 384], [200, 466], [290, 466]]), ...murs([[196, 274], [196, 172], [100, 172]]), ...murs([[252, 172], [252, 298]])] },
  chapelet: { tee: [102, 490, 140, 62], tip: 'La grande passerelle a ses garde-corps : un tir droit y file tout seul. Les îlots de gauche se jouent en douceur.', bars: [...murs([[66, 470], [66, 540], [92, 566], [274, 566], [300, 540], [300, 474], [288, 462], [288, 164], [306, 144], [306, 66], [282, 40], [80, 40], [56, 60], [56, 150]]), ...murs([[232, 172], [232, 456]])] },
  herse: { grounds: [], bumps: [{ x: 214, y: 306, r: 18, m: 'stone' }], movers: [{ k: 'gate', a: [88, 404], b: [152, 404], r: 5, period: 3.2, open: 2.1 }, { k: 'gate', a: [184, 208], b: [246, 208], r: 5, period: 3.2, open: 2.1, phase: 0.55 }] },
  volcan: { tee: [88, 480, 184, 82], tip: 'Les courants des deux flancs mènent au nord : de là, la grande passerelle descend au cœur du cratère.',
    grounds: [eau({ circle: [180, 250, 90] }), { s: 'grass', circle: [180, 250, 56] }, pont(150, 140, 60, 70), pont(82, 224, 56, 52)], bars: [{ a: [137, 274], b: [155, 297], r: 5, m: 'stone' }, { a: [155, 297], b: [205, 297], r: 5, m: 'stone' }, { a: [205, 297], b: [223, 274], r: 5, m: 'stone' }, ...murs([[148, 156], [148, 206]]), ...murs([[212, 156], [212, 206]])], movers: [{ k: 'spin', c: [180, 400], len: 24, r: 5, arms: 2, period: 3 }],
    forces: [...flux(arc(180, 270, 132, 30, -62), 24, 190), ...flux(arc(180, 270, 132, 150, 242), 24, 190)] },
  engrenage: { grounds: [], movers: [{ k: 'spin', c: [180, 96], len: 30, r: 6, arms: 2, period: 5 }, { k: 'gate', a: [180, 426], b: [180, 478], r: 5, period: 3.6, open: 2 }], forces: [turbo([30, 300, 142, 50], UP, 640), ...flux(arc(180, 190, 104, 190, 350), 40, 170), cour([188, 260, 142, 90], [0, 1], 130)] },
  escalier: { tip: 'Chaque marche est courbe : longe-la, le courant te hisse à la suivante.', bars: [...murs(curve([[24, 412], [110, 410], [206, 372]]), 'rail', 6), ...murs(curve([[336, 256], [250, 252], [154, 214]]), 'rail', 6)], forces: [cour([[220, 330], [336, 300], [336, 440], [220, 440]], [-0.35, -1], 170), cour([[24, 150], [140, 170], [140, 290], [24, 290]], [0.3, -1], 170)] },
  jetee: { tee: [60, 456, 108, 92], bars: murs([[46, 562], [46, 130], ...arc(116, 130, 70, 180, 270), [314, 60], [314, 188]], 'rail', 5), tip: 'Longe le garde-corps : il fait tourner la balle vers le trou. Côté lagon, rien ne la retient.' },
  scie: { solids: [bloc([[24, 452], [120, 424], [134, 412], [120, 400], [24, 372]]), bloc([[336, 336], [226, 306], [212, 292], [226, 278], [336, 248]]), bloc([[24, 214], [124, 186], [138, 172], [124, 158], [24, 130]])] },
  miroirs: { forces: flux(curve([[76, 470], [78, 392], [150, 358], [246, 350], [276, 300], [246, 252], [150, 242], [80, 208], [76, 130]], 5), 34, 170) },
  atoll: { outline: rond(28, 28, 332, 572, 110), grounds: [eau({ poly: oval(180, 300, 90, 160) }), { s: 'grass', poly: oval(180, 300, 48, 66) }, pont(152, 350, 56, 120), pont(154, 132, 52, 120)], tip: 'Deux larges pontons traversent le lagon. Sinon, le grand anneau fait le tour sans risque.' },
  serpent: { forces: flux(curve([[160, 526], [262, 518], [298, 440], [250, 352], [170, 338], [92, 312], [74, 232], [112, 142], [190, 132]], 5), 36, 170) },
  chevrons: { bars: [...murs(curve([[24, 430], [100, 404], [168, 350]]), 'rail', 7), ...murs(curve([[336, 300], [256, 270], [186, 214]]), 'rail', 7)], forces: [cour([[190, 330], [330, 340], [330, 450], [190, 450]], [-0.2, -1], 150)] },
  donjon: { forces: [...flux(curve([[196, 498], [126, 478], [118, 390], [118, 280]], 5), 34, 180), ...flux(curve([[110, 170], [190, 166], [262, 180], [284, 240]], 5), 32, 130)], bumps: [] },
  nenuphars: { grounds: [eau({ rect: [24, 24, 312, 552] }), { s: 'grass', poly: rond(30, 424, 220, 570, 44) }, { s: 'grass', circle: [234, 330, 98] }, { s: 'grass', circle: [122, 212, 92] }, { s: 'grass', poly: rond(36, 32, 324, 142, 44) }, { s: 'grass', poly: [[106, 440], [186, 492], [256, 392], [176, 340]], look: 'planks' }, pont(64, 110, 116, 40)] },
  epingle: { forces: [turbo([32, 340, 114, 46], UP, 700), ...flux(arc(180, 168, 91, 180, 360), 38, 210), cour([214, 200, 114, 120], [0, 1], 120)] },
  corniche: { bars: murs([[162, 566], [150, 420], [34, 170], [40, 40], [192, 40]], 'rail', 5), tip: 'Appuie-toi sur la paroi de gauche : elle guide la balle jusqu’au drapeau. À droite, c’est le vide.' },
  canyon: { forces: flux(curve([[150, 486], [206, 420], [262, 356], [190, 282], [100, 180], [112, 98], [180, 78]], 5), 32, 160) },
  paravent: { outline: [[336, 560], [24, 560], ...arc(180, 196, 156, 180, 360, 156)], solids: [bloc([[106, 206], [130, 206], [130, 246], [230, 246], [230, 206], [254, 206], [254, 270], [106, 270]], 'stone')], tip: 'La voûte du fond renvoie la balle vers le trou : contourne l’abri et laisse la courbe travailler.' },
  passerelles: { grounds: [eau({ rect: [24, 230, 312, 146] }), pont(78, 226, 40, 154), pont(160, 226, 52, 154), pont(250, 226, 80, 154)] },
  lagune: { forces: [cour([30, 230, 48, 180], UP, 120), cour([282, 230, 48, 180], UP, 120)] },
};
/** Petits terrains : angles à peine adoucis, pour garder toute la zone de départ. */
const PETITS = new Set(['potager', 'mouchoir', 'crochet', 'croix', 'epingle']);
/** Terrains les plus dépouillés : gardés à l'entraînement et entre amis, avec leurs records, mais plus tirés au sort. */
const SOBRES = new Set('pre radeau souche banc portes fente ruban losange diagonale billard mouchoir gue presquile chaussee fourche quilles peigne tamis dalles piege raccourci collier rives devers jumeaux delta'.split(' '));
export const revoir = (c: Course): Course => { const n = REVUS[c.id], o = { ...c, ...n }; if (SOBRES.has(c.id)) o.rest = true; if (c.theme !== 'iles' && !n?.outline) o.outline = arrondir(o.outline, PETITS.has(c.id) ? 26 : 46, [...(o.tee ? [o.tee] : []), ...(o.tee2 ? [o.tee2] : [])]); return o; };
