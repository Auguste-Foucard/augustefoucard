/** Horloge des animations du terrain. En partie, c'est l'heure réelle ; pendant un replay, elle peut s'arrêter ou accélérer. */
let base = 0, mark = 0, rate = 1;
/** Millisecondes écoulées à cette horloge. */
export const now = () => base + (performance.now() - mark) * rate;
export const speed = () => rate;
export function setSpeed(r: number) { base = now(); mark = performance.now(); rate = r; }
