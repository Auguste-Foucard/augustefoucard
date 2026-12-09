// La chorégraphie du vieux disque : pas un jeu de rythme, un spectacle. Le personnage danse parce qu'il se sent enfin bien.
// Tout vient de l'horloge du morceau (t : secondes de lecture du fichier) : sept moments qui se fondent l'un dans l'autre, de l'écoute
// timide au lâcher-prise complet. choreo(t, e) rend les « intentions » du moment ; le danseur (scenes9.js) en fait des gestes.
//
//   0:00  Lancement    le disque tourne, le diamant se pose (sur la platine)
//   0:05  Écoute       il hoche doucement la tête
//   0:20  Éveil        les épaules s'y mettent, il se balance d'un pied sur l'autre
//   0:40  Rythme       il tape du pied, puis se met à marcher le rythme
//   1:10  Lâcher prise il danse vraiment : bras, hanches, tout le corps
//   1:50  Libération   les yeux fermés, les bras grands ouverts (le pont, vers 2:10, se fait tendre et lent)
//   2:40  Corps et âme les bras en l'air, il rebondit, il tourne, il rit
//   3:30  la dernière note : il retient la pose, puis souffle
import { clamp, lerp } from './util.js';

const sm = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
/** Interpolation douce entre des points [t, v]. */
function curve(K, t) { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const [t0, v0] = K[i - 1], [t1, v1] = K[i]; return lerp(v0, v1, sm(t0, t1, t)); } return K[K.length - 1][1]; }

export const MOMENTS = [['Lancement', 0], ['Écoute', 5], ['Éveil', 20], ['Rythme', 40], ['Lâcher prise', 70], ['Libération', 110], ['Corps et âme', 160]];
export const END = { pose: 209.2, release: 211.2 }; // la dernière note, puis le souffle
/** L'élan (0..1) : l'énergie de la danse au fil du morceau. */
const INTENSITY = [[0, 0.04], [5, 0.07], [20, 0.15], [40, 0.27], [56, 0.36], [70, 0.5], [90, 0.63], [110, 0.68], [126, 0.64], [133, 0.42], [148, 0.42], [158, 0.64], [162, 0.82], [176, 0.93], [196, 1], [209, 1], [211.5, 0.5], [214, 0.18]];

/** Le moment (nom) à l'instant t. */
export function momentAt(t) { let m = MOMENTS[0][0]; for (const [n, s] of MOMENTS) if (t >= s) m = n; return m; }
/** e : l'énergie du morceau à cet instant (0..1) : elle ne fait que nuancer (±12 %), le déroulé reste celui du spectacle. */
export function choreo(t, e = 0.5) {
  const fin = sm(END.pose - 0.8, END.pose + 0.7, t); const rel = sm(END.release, END.release + 1.6, t);
  const Z = {
    t, moment: momentAt(t), fin, rel,
    I: clamp(curve(INTENSITY, t) * (0.88 + 0.24 * e), 0, 1),
    nod: 1 - 0.35 * sm(40, 70, t),                       // le hochement de tête, sur le temps
    sway: 0.35 + 0.65 * sm(12, 36, t),                   // le balancement d'un pied sur l'autre
    sh: sm(20, 34, t),                                   // les épaules, une par temps
    tap: sm(40, 45, t) * (1 - sm(54, 58, t)),            // le pied qui tape (avant de se mettre à marcher)
    step: t >= 55.5 && t < END.release + 0.5 && !(fin > 0.5 && rel < 0.5) ? 1 : 0, // les pas (il s'arrête sur la dernière note)
    grow: clamp(sm(36, 72, t) * 0.55 + sm(70, 112, t) * 0.4 + sm(112, 130, t) * 0.05, 0, 1), // la joie qui gagne (dos qui se redresse, répertoire des bras)
    wide: sm(109, 115, t) * (1 - sm(158, 162, t)),       // les bras grands ouverts
    up: sm(158, 163, t),                                 // les bras en l'air
    tender: sm(130, 134, t) * (1 - sm(148, 154, t)),     // le pont : tout se fait lent et tendre
    close: sm(108, 112, t) * (1 - 0.0),                  // les yeux fermés (le danseur les rouvre un instant par moments)
    hop: sm(166, 176, t),                                // les rebonds de joie
    laugh: sm(162, 172, t),
    warm: clamp(0.12 + t / 175, 0, 1),                   // la pièce se réchauffe
    vibe: clamp((t - 8) / 125, 0, 1),                    // la guirlande s'allume
  };
  if (Z.tender > 0) { Z.I = lerp(Z.I, 0.4, Z.tender); }
  return Z;
}
