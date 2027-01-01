/** Cadres de prestige : mêmes matières que l'emblème du même palier. L'ouverture est libre, le portrait n'est jamais masqué. Aucun effet sur le jeu. */
import { cadre } from './emblem.ts';
/** Portrait encadré, pour les cartes de joueur. Sans prestige, le portrait reste tel quel. */
export const framed = (n: number | undefined, html: string) => (n ? `<span class="pfw">${html}${cadre(n)}</span>` : html);
