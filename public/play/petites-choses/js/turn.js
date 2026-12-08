// Se retourner : un personnage dessiné de profil se tourne vers l'autre côté sans qu'on voie un simple « miroir ».
// Tout ce qui est dessiné avec un signe (dir / flip : −1 regarde à gauche, +1 à droite) peut être confié à smoothFacing :
// la propriété garde son nom et sa valeur (±1 au repos), mais un changement de signe devient un vrai demi-tour de
// quelques dixièmes de seconde. La silhouette ne s'écrase jamais en carte fine : elle se resserre à peine (un trois-quarts),
// le corps se creuse un peu au passage (turnDip : à ajouter à la hauteur du dessin) et ne s'inverse qu'à mi-parcours,
// pendant que l'élan du demi-tour (le petit saut) cache le raccord.
import { G } from './engine.js';

export const TURN_T = 0.46; /* durée d'un demi-tour (s) */
const NARROW = 0.42; /* de combien la silhouette se resserre au plus étroit (0 : pas du tout) */
const mag = (u) => 1 - NARROW * Math.sin(Math.PI * u) ** 1.3;

/**
 * Remplace obj[key] (±1) par une valeur animée : écrire un signe contraire lance le demi-tour, lire donne la largeur
 * signée du moment (jamais plus étroite que 1 − NARROW). T : durée ; fast : retournements instantanés (retour au miroir).
 */
export function smoothFacing(obj, key = 'dir', T = TURN_T) {
  let to = Math.sign(obj[key]) || 1, from = to, t0 = -99; const born = G.t;
  Object.defineProperty(obj, key, {
    configurable: true, enumerable: true,
    get() {
      const u = (G.t - t0) / T; if (u >= 1 || u < 0) return to;
      return (u < 0.5 ? from : to) * mag(u);
    },
    set(v) {
      const s = Math.sign(v) || to; if (s === to) return; /* même sens : rien à faire */
      if (G.t - born < 0.25) { to = from = s; t0 = -99; return; } /* tout juste créé : on le place, on ne le fait pas pivoter */
      const u = (G.t - t0) / T; from = u >= 0 && u < 1 ? (u < 0.5 ? from : to) : to; to = s; t0 = G.t;
    },
  });
  Object.defineProperty(obj, `${key}Turn`, { configurable: true, enumerable: false, get() { const u = (G.t - t0) / T; return u >= 0 && u < 1 ? u : 0; } });
  return obj;
}
/** L'élan du demi-tour : 0 au repos, un petit creux/saut au milieu (à retrancher à la hauteur, en unités du dessin). */
export const turnHop = (u, h = 3) => (u > 0 ? Math.sin(Math.PI * u) * h : 0);
