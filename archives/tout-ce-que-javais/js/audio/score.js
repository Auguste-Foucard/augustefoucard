// TOUT CE QUE J'AVAIS — partition.
// Thème principal (« Toi ») : sol – mi♭ – ré. Une sixte mineure qui monte, un pas qui retombe.
// Le ré ne se résout jamais vraiment… sauf à la toute dernière note du jeu.
// Tonalité : mi♭ majeur / do mineur. Mesure à 3 temps. Hauteurs en MIDI (do4 = 60).

// bass : basse ; v : accords (main gauche) ; v2 : accord après résolution (temps 2) ;
// mel : [temps, hauteur, durée en temps]
export const THEME = [
  // — A : la question
  { ch: 'Mi♭(9)', bass: 39, v: [46, 53, 55, 58], mel: [[0, 67, 1], [1, 75, 1], [2, 74, 1]] },
  { ch: 'Sol m/Ré', bass: 38, v: [46, 53, 55, 58], mel: [[0, 70, 3]] },
  { ch: 'Do m9', bass: 36, v: [43, 51, 55, 58], mel: [[0, 67, 1], [1, 75, 1], [2, 74, 1]] },
  { ch: 'Si♭ sus', bass: 34, v: [41, 51, 53, 58], v2: [41, 50, 53, 58], mel: [[0, 77, 3]] },
  { ch: 'La♭ 7M', bass: 44, v: [51, 55, 60, 63], mel: [[0, 75, 1], [1, 74, 1], [2, 72, 1]] },
  { ch: 'Mi♭/Sol', bass: 43, v: [51, 55, 58, 63], mel: [[0, 70, 2], [2, 67, 1]] },
  { ch: 'Fa m7', bass: 41, v: [48, 51, 56, 60], mel: [[0, 68, 1], [1, 67, 1], [2, 65, 1]] },
  { ch: 'Si♭7 sus', bass: 34, v: [41, 44, 51, 53], v2: [41, 44, 50, 53], mel: [[0, 65, 3]] },
  // — A' : l'élan, puis le retour
  { ch: 'Mi♭(9)', bass: 39, v: [46, 53, 55, 58], mel: [[0, 67, 1], [1, 75, 1], [2, 74, 1]] },
  { ch: 'Sol m/Ré', bass: 38, v: [46, 53, 55, 58], mel: [[0, 70, 3]] },
  { ch: 'Do m9', bass: 36, v: [43, 51, 55, 58], mel: [[0, 67, 1], [1, 75, 1], [2, 74, 1]] },
  { ch: 'La♭ 7M', bass: 44, v: [51, 55, 60, 63], mel: [[0, 79, 3]], peak: true },
  { ch: 'Mi♭/Sol', bass: 43, v: [51, 55, 58, 62], mel: [[0, 77, 1], [1, 75, 1], [2, 74, 1]], peak: true },
  { ch: 'Do m7', bass: 36, v: [43, 51, 55, 58], mel: [[0, 75, 2], [2, 72, 1]] },
  { ch: 'Si♭11', bass: 34, v: [41, 48, 51, 56], mel: [[0, 72, 1], [1, 70, 1], [2, 68, 1]] },
  { ch: 'Mi♭(9)', bass: 39, v: [46, 53, 55, 58], mel: [[0, 67, 3]], end: true },
];

// Contre-chant du violoncelle (A') : une ligne qui monte pendant que la mélodie redescend.
export const CELLO_COUNTER = [55, 53, 51, 48, 50, 51, 53, 55];
// Déchant des violons (A')
export const VIOLIN_DESCANT = [82, 82, 79, 84, 82, 79, 80, 79];

// Le même thème, réharmonisé en do mineur. `pain` (0..1) assombrit progressivement l'harmonie.
export function sacrificeBar(i, pain) {
  const b = [
    { ch: 'Do m9', bass: 36, v: [43, 51, 55, 58], mel: [[0, 67, 1], [1, 75, 1], [2, 74, 1]] },
    { ch: 'La♭ 7M(9)', bass: 44, v: [51, 55, 58, 60], mel: [[0, 70, 3]] },
    { ch: 'Fa m9', bass: 41, v: [48, 51, 55, 56], mel: [[0, 67, 1], [1, 75, 1], [2, pain > 0.4 ? 73 : 74, 1]] },
    { ch: 'Sol7', bass: 43, v: [50, 53, 55, 60], v2: pain > 0.6 ? [50, 53, 56, 59] : [50, 53, 55, 59], mel: [[0, 77, 3]] },
    { ch: 'La♭ 7M', bass: 44, v: [51, 55, 60, 63], mel: [[0, 75, 1], [1, 74, 1], [2, 72, 1]] },
    { ch: 'Do m/Sol', bass: 43, v: [48, 51, 55, 60], mel: [[0, 70, 2], [2, 67, 1]] },
    { ch: 'Ré ø', bass: 38, v: [50, 53, 56, 60], mel: [[0, 68, 1], [1, 67, 1], [2, 65, 1]] },
    { ch: pain > 0.7 ? 'Sol7(♭9)' : 'Sol7', bass: 43, v: pain > 0.7 ? [47, 53, 56, 59] : [47, 50, 53, 59], mel: [[0, 65, 3]] },
  ];
  return b[i % 8];
}

// L'attente : deux accords qui ne mènent nulle part, une horloge, un thème sans fin.
export const WAITING = [
  { ch: 'La♭ 7M', bass: 44, v: [51, 55, 60], pulse: 63, mel: [[0, 67, 1], [1, 75, 2]] },
  { ch: 'La♭ 7M', bass: null, v: [51, 55, 60], pulse: 63, mel: [] },
  { ch: 'Fa m9', bass: 41, v: [48, 51, 55], pulse: 63, mel: [[0, 67, 1], [1, 75, 2]] },
  { ch: 'Fa m9', bass: null, v: [48, 51, 55], pulse: 63, pulseStop: 1, mel: [], maybe: [2.5, 74, 1.5] },
];

// La solitude : quelques notes, très espacées. Chaque cellule dure 2 mesures (pédale tenue).
export const SOLITUDE = [
  { notes: [[0, 79], [4.5, 75]], low: 39 },
  { notes: [[1, 74]], low: null },
  { notes: [[0, 70], [3.5, 67]], low: 44 },
  { notes: [[2, 75]], low: null },
  { notes: [[0, 79], [3, 75], [4.5, 74]], low: 36 },
  { notes: [[1.5, 68]], low: 41 },
];

// Coda de la reconstruction : le motif une dernière fois, puis — enfin — la résolution.
export const CODA = [
  { ch: 'Mi♭(9)', bass: 39, v: [46, 53, 55, 58], mel: [[0, 67, 1.2], [1.3, 75, 1.2], [2.6, 74, 3]], slow: 1.25 },
  { ch: 'La♭ 7M', bass: 44, v: [51, 55, 60], mel: [], slow: 1.35 },
  { ch: 'Mi♭', bass: 39, v: [46, 51, 55, 58], mel: [[1.6, 75, 6]], slow: 1.6, last: true },
];
