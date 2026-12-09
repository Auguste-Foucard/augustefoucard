// La chorégraphie du vieux disque : pas un jeu de rythme, un spectacle. Le personnage danse parce qu'il se sent enfin bien.
// Tout vient de l'horloge du morceau (t : secondes de lecture du fichier) : sept moments qui se fondent l'un dans l'autre, de l'écoute
// timide au lâcher-prise complet. choreo(t, e) rend les « intentions » du moment ; le danseur (scenes9.js) en fait des gestes.
//
// Le morceau (3:33) est joué en extrait (~2:10, coupes sur un premier temps) : t est le temps du spectacle, pas celui du fichier.
//   0:00  Lancement    le disque tourne, le diamant se pose (sur la platine)
//   0:05  Écoute       il hoche doucement la tête
//   0:13  Éveil        les épaules s'y mettent, il se balance d'un pied sur l'autre
//   0:24  Rythme       il tape du pied, puis se met à marcher le rythme
//   0:37  Lâcher prise il danse vraiment : bras, hanches, tout le corps
//   0:53  Libération   les yeux fermés, les bras grands ouverts (le pont, vers 1:01, se fait tendre et lent)
//   1:16  Corps et âme les bras en l'air, il rebondit, il tourne, il rit
//   2:06  la dernière note : il retient la pose, puis souffle
import { clamp, lerp } from './util.js';

const sm = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
/** Interpolation douce entre des points [t, v]. */
function curve(K, t) { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const [t0, v0] = K[i - 1], [t1, v1] = K[i]; return lerp(v0, v1, sm(t0, t1, t)); } return K[K.length - 1][1]; }

export const TOTAL = 130.1; // la durée du spectacle (s) : un extrait du morceau (voir segs dans audio/vinyle.json)
export const MOMENTS = [['Lancement', 0], ['Écoute', 5], ['Éveil', 13], ['Rythme', 24], ['Lâcher prise', 37], ['Libération', 53], ['Corps et âme', 76]];
/** La dernière note, puis le souffle (par rapport à la fin du morceau). */
export const endsOf = (total = TOTAL) => ({ pose: total - 4, release: total - 2 });
const curveOf = (total) => [[0, 0.04], [5, 0.07], [13, 0.15], [24, 0.27], [33, 0.38], [38, 0.55], [50, 0.66], [58, 0.68], [62, 0.44], [74, 0.42], [78, 0.7], [82, 0.85], [92, 0.95], [104, 1], [total - 4, 1], [total - 1.5, 0.5], [total + 0.5, 0.18]];

/** Le moment (nom) à l'instant t. */
export function momentAt(t) { let m = MOMENTS[0][0]; for (const [n, s] of MOMENTS) if (t >= s) m = n; return m; }
/** e : l'énergie du morceau à cet instant (0..1) : elle ne fait que nuancer (±12 %), le déroulé reste celui du spectacle. */
export function choreo(t, e = 0.5, total = TOTAL) {
  const END = endsOf(total); const fin = sm(END.pose - 0.8, END.pose + 0.7, t); const rel = sm(END.release, END.release + 1.6, t);
  const Z = {
    t, moment: momentAt(t), fin, rel,
    I: clamp(curve(curveOf(total), t) * (0.88 + 0.24 * e), 0, 1),
    nod: 1 - 0.35 * sm(24, 40, t),                       // le hochement de tête, sur le temps
    sway: 0.35 + 0.65 * sm(8, 22, t),                    // le balancement d'un pied sur l'autre
    sh: sm(13, 24, t),                                   // les épaules, une par temps
    tap: sm(24, 27, t) * (1 - sm(30, 33, t)),            // le pied qui tape (avant de se mettre à marcher)
    step: t >= 31.5 && t < END.release + 0.5 && !(fin > 0.5 && rel < 0.5) ? 1 : 0, // les pas (il s'arrête sur la dernière note)
    grow: clamp(sm(20, 38, t) * 0.55 + sm(36, 56, t) * 0.4 + sm(56, 70, t) * 0.05, 0, 1), // la joie qui gagne (dos qui se redresse, répertoire des bras)
    wide: sm(52, 57, t) * (1 - sm(75, 79, t)),           // les bras grands ouverts
    up: sm(77, 82, t),                                   // les bras en l'air
    tender: sm(61.5, 63.5, t) * (1 - sm(73, 77, t)),     // le pont : tout se fait lent et tendre
    eyes: t < 37 ? 0 : t < 53 ? 1 : t < 76 ? 2 : 3,      // les yeux : ouverts, une mesure sur quatre, presque tout le temps, la joie
    hop: sm(84, 92, t),                                  // les rebonds de joie
    laugh: sm(80, 88, t),
    warm: clamp(0.12 + t / 105, 0, 1),                   // la pièce se réchauffe
    vibe: clamp((t - 6) / 80, 0, 1),                     // la guirlande s'allume
  };
  if (Z.tender > 0) { Z.I = lerp(Z.I, 0.4, Z.tender); }
  return Z;
}
