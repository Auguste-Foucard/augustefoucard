// La chorégraphie du vieux disque : un petit jeu de danse, doux. Le personnage danse parce qu'il se sent enfin bien ; le joueur l'accompagne du doigt.
// Tout vient de l'horloge du morceau (t = tau : secondes de lecture de l'extrait, voir segs dans audio/vinyle.json et scripts/gamemap.py) :
// quatre phases qui se fondent l'une dans l'autre, de l'écoute timide au lâcher-prise complet. choreo(t, e) rend les « intentions » du moment ;
// le danseur (scenes9.js) en fait des gestes ; ce que fait le joueur (jeu.js) vient s'y ajouter, sans jamais rien casser.
//
//   0:00  Lancement     le disque tourne, le diamant se pose (sur la platine)
//   0:05  Découverte    il hoche doucement la tête, un petit sourire, un balancement discret
//   0:15  Groove        les épaules, de petits pas sur le côté, les genoux, les bras (les premiers cercles)
//   0:30  Lâcher prise  les hanches, des gestes plus amples, de petites rotations, des enchaînements
//   0:55  le break      la batterie se tait : il se fige, la basse seule le fait onduler... puis tout revient
//   0:57  Corps et âme  il ferme les yeux, il sourit pleinement, tout le corps danse ; la dernière phrase, plus aucune indication
//   1:10  la dernière note : il retient la pose, puis souffle
import { clamp, lerp } from './util.js';

const sm = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
/** Interpolation douce entre des points [t, v]. */
function curve(K, t) { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const [t0, v0] = K[i - 1], [t1, v1] = K[i]; return lerp(v0, v1, sm(t0, t1, t)); } return K[K.length - 1][1]; }

export const TOTAL = 74.75; // la durée du spectacle (s) : un extrait du morceau (voir segs dans audio/vinyle.json)
export const BREAK = [55.32, 57.16]; // le break de la batterie (tau)
export const MOMENTS = [['Lancement', 0], ['Découverte', 5], ['Groove', 14.7], ['Lâcher prise', 30], ['Corps et âme', 57.16]];
/** La dernière note (tau), puis le souffle. */
export const endsOf = (total = TOTAL) => ({ pose: total - 4.7, release: total - 2.4 });
const curveOf = (total, b) => [[0, 0.04], [5, 0.07], [11, 0.14], [14.7, 0.24], [22, 0.32], [30, 0.44], [38, 0.56], [46, 0.62], [b[0] - 1.2, 0.68], [b[0], 0.3], [b[1] - 0.1, 0.3], [b[1] + 0.9, 0.88], [62, 0.95], [66, 1], [total - 4.7, 1], [total - 2.2, 0.5], [total + 0.5, 0.18]];

/** Le moment (nom) à l'instant t. */
export function momentAt(t) { let m = MOMENTS[0][0]; for (const [n, s] of MOMENTS) if (t >= s) m = n; return m; }
/** e : l'énergie du morceau à cet instant (0..1) : elle ne fait que nuancer (±12 %), le déroulé reste celui du spectacle. */
export function choreo(t, e = 0.5, total = TOTAL, brk = BREAK) {
  const END = endsOf(total); const fin = sm(END.pose - 0.8, END.pose + 0.7, t); const rel = sm(END.release, END.release + 1.6, t);
  const bk = sm(brk[0] - 0.15, brk[0] + 0.25, t) * (1 - sm(brk[1] - 0.05, brk[1] + 0.15, t)); // 1 pendant le break
  const Z = {
    t, moment: momentAt(t), fin, rel, brk: bk,
    I: clamp(curve(curveOf(total, brk), t) * (0.9 + 0.2 * e), 0, 1),
    nod: 1 - 0.35 * sm(24, 40, t),                       // le hochement de tête, sur le temps
    sway: 0.35 + 0.65 * sm(8, 20, t),                    // le balancement d'un pied sur l'autre
    sh: sm(15, 24, t),                                   // les épaules, une par temps
    tap: sm(16, 19, t) * (1 - sm(24, 27, t)),            // le pied qui tape (avant de se mettre à marcher)
    step: t >= 25 && t < END.release + 0.5 && !(fin > 0.5 && rel < 0.5) && !bk ? 1 : 0, // les pas (il s'arrête au break et sur la dernière note)
    grow: clamp(sm(14, 34, t) * 0.5 + sm(30, 50, t) * 0.35 + sm(56, 66, t) * 0.15, 0, 1), // la joie qui gagne (dos qui se redresse, répertoire des bras)
    wide: sm(58, 60.5, t) * (1 - sm(64, 66, t)) * (1 - bk), // les bras grands ouverts (corps et âme)
    up: sm(66, 69, t) * (1 - bk),                        // les bras en l'air, sur la dernière phrase
    tender: 0,
    eyes: t < 30 ? 0 : t < 46 ? 1 : t < 57.16 ? 2 : 3,   // les yeux : ouverts, une mesure sur quatre, presque tout le temps, la joie
    hop: sm(61, 65, t) * (1 - bk),                       // les rebonds de joie
    laugh: sm(60, 66, t),
    warm: clamp(0.12 + t / 80, 0, 1),                    // la pièce se réchauffe
    vibe: clamp((t - 5) / 45, 0, 1),                     // la guirlande s'allume
  };
  return Z;
}
