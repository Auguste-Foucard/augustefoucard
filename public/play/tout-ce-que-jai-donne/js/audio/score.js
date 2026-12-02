// TOUT CE QUE J’AI DONNÉ — partition originale.
// Le motif : mi♭ – si♭ – la♭ – fa. Une quinte qui monte (on offre), deux pas qui retombent,
// et une note qui reste en suspens. Il ne se pose sur sol (la tierce, « à lui ») qu’à la toute fin.
// Mi♭ majeur, mesure à 3 temps. Hauteurs MIDI (do4 = 60).

export const MOTIF = [[0, 63], [0.55, 70], [1.1, 68], [1.8, 65]];

// bass : basse ; v : accord ; v2 : accord du 3e temps ; mel : [temps, hauteur, durée]
export const THEME = [
  // — A : l’offrande
  { ch: 'Mi♭(9)', bass: 39, v: [46, 53, 55, 58], mel: [[0, 63, 1], [1, 70, 1], [2, 68, 1]] },
  { ch: 'Si♭ sus', bass: 34, v: [41, 51, 53, 58], v2: [41, 50, 53, 58], mel: [[0, 65, 3]] },
  { ch: 'Do m7', bass: 36, v: [43, 51, 55, 58], mel: [[0, 63, 1], [1, 70, 1], [2, 68, 1]] },
  { ch: 'La♭ 7M', bass: 44, v: [51, 55, 60, 63], mel: [[0, 67, 3]] },
  { ch: 'Fa m7', bass: 41, v: [48, 51, 56, 60], mel: [[0, 68, 1], [1, 67, 1], [2, 65, 1]] },
  { ch: 'Mi♭/Sol', bass: 43, v: [51, 55, 58, 63], mel: [[0, 63, 2], [2, 65, 1]] },
  { ch: 'La♭(9)', bass: 44, v: [51, 56, 58, 63], mel: [[0, 70, 3]] },
  { ch: 'Si♭ sus', bass: 34, v: [41, 51, 53, 58], v2: [41, 50, 53, 58], mel: [[0, 65, 3]] },
  // — A′ : l’élan
  { ch: 'Mi♭(9)', bass: 39, v: [46, 53, 55, 58], mel: [[0, 63, 1], [1, 70, 1], [2, 68, 1]] },
  { ch: 'Si♭/Ré', bass: 38, v: [46, 53, 58, 62], mel: [[0, 65, 2], [2, 67, 1]] },
  { ch: 'Do m9', bass: 36, v: [43, 50, 51, 58], mel: [[0, 70, 1], [1, 75, 1], [2, 74, 1]] },
  { ch: 'La♭ 7M', bass: 44, v: [51, 55, 60, 63], mel: [[0, 75, 3]], peak: true },
  { ch: 'Fa m6', bass: 41, v: [48, 50, 56, 60], mel: [[0, 74, 1], [1, 72, 1], [2, 70, 1]], peak: true },
  { ch: 'Mi♭/Sol', bass: 43, v: [51, 55, 58, 63], mel: [[0, 70, 2], [2, 68, 1]] },
  { ch: 'Fa m7/Si♭', bass: 34, v: [44, 48, 51, 56], mel: [[0, 68, 1], [1, 67, 1], [2, 65, 1]] },
  { ch: 'Mi♭(9)', bass: 39, v: [46, 53, 55, 58], mel: [[0, 65, 3]], end: true },
];

// contre-chant du violoncelle (A′) : il monte quand la mélodie descend
export const CELLO_COUNTER = [51, 53, 55, 56, 60, 58, 60, 58];
// déchant des violons (A′)
export const VIOLIN_DESCANT = [82, 77, 79, 84, 80, 79, 80, 79];

// « Encore un peu » : le même thème en do mineur ; pain (0..1) assombrit l’harmonie
export function sacrificeBar(i, pain) {
  const b = [
    { ch: 'Do m9', bass: 36, v: [43, 50, 51, 58], mel: [[0, 63, 1], [1, 70, 1], [2, 68, 1]] },
    { ch: 'Sol7 sus', bass: 43, v: [50, 53, 55, 60], v2: pain > 0.6 ? [47, 53, 56, 59] : [47, 53, 55, 59], mel: [[0, 65, 3]] },
    { ch: 'La♭ 7M', bass: 44, v: [51, 55, 60, 63], mel: [[0, 63, 1], [1, 70, 1], [2, pain > 0.45 ? 67 : 68, 1]] },
    { ch: 'Fa m(9)', bass: 41, v: [48, 51, 55, 56], mel: [[0, 67, 3]] },
    { ch: 'Ré ø', bass: 38, v: [50, 53, 56, 60], mel: [[0, 68, 1], [1, 67, 1], [2, 65, 1]] },
    { ch: 'Do m/Sol', bass: 43, v: [48, 51, 55, 60], mel: [[0, 63, 2], [2, 65, 1]] },
    { ch: 'La♭ 7M♯11', bass: 44, v: [51, 55, 60, 62], mel: [[0, 70, 3]] },
    { ch: pain > 0.7 ? 'Sol7(♭9)' : 'Sol7', bass: 43, v: pain > 0.7 ? [47, 53, 56, 59] : [47, 50, 53, 59], mel: [[0, 65, 3]] },
  ];
  return b[i % 8];
}

// « Choisis-moi » : deux accords qui ne mènent nulle part, une note comme une horloge ; le motif reste inachevé
export const WAITING = [
  { ch: 'La♭ 7M', bass: 44, v: [51, 55, 60], pulse: 63, mel: [[0, 63, 1], [1, 70, 2]] },
  { ch: 'La♭ 7M', bass: null, v: [51, 55, 60], pulse: 63, mel: [] },
  { ch: 'Fa m9', bass: 41, v: [48, 51, 55], pulse: 63, mel: [[0, 63, 1], [1, 70, 2]] },
  { ch: 'Fa m9', bass: null, v: [48, 51, 55], pulse: 63, pulseStop: 1, mel: [], maybe: [2.5, 68, 1.5] },
];

// « Tout ce qu’il reste » : quelques notes du motif, très espacées
export const SOLITUDE = [
  { notes: [[0, 70], [4.5, 68]], low: 39 },
  { notes: [[1, 65]], low: null },
  { notes: [[0, 63], [3.5, 70]], low: 44 },
  { notes: [[2, 68]], low: null },
  { notes: [[0, 75], [3, 70], [4.5, 68]], low: 36 },
  { notes: [[1.5, 65]], low: 41 },
];

// « Moi aussi » : la même mélodie, une harmonie nouvelle — plus claire, plus à lui
export const RECON = [
  { ch: 'La♭ 7M(9)', bass: 44, v: [51, 55, 58, 60], mel: [[0, 63, 1], [1, 70, 1], [2, 68, 1]] },
  { ch: 'Sol m7', bass: 43, v: [50, 53, 58, 62], mel: [[0, 65, 3]] },
  { ch: 'Fa m9', bass: 41, v: [48, 51, 55, 56], mel: [[0, 63, 1], [1, 70, 1], [2, 68, 1]] },
  { ch: 'Si♭6', bass: 34, v: [41, 50, 53, 55], mel: [[0, 67, 3]] },
  { ch: 'La♭(9)', bass: 44, v: [51, 56, 58, 63], mel: [[0, 68, 1], [1, 67, 1], [2, 65, 1]] },
  { ch: 'Do m7', bass: 36, v: [43, 51, 55, 58], mel: [[0, 63, 2], [2, 65, 1]] },
  { ch: 'La♭ 7M', bass: 44, v: [51, 55, 60, 63], mel: [[0, 70, 3]] },
  { ch: 'Si♭(9)', bass: 34, v: [41, 48, 50, 58], mel: [[0, 65, 3]] },
  { ch: 'Mi♭(9)', bass: 39, v: [46, 53, 55, 58], mel: [[0, 63, 1], [1, 70, 1], [2, 68, 1]] },
  { ch: 'Sol m/Ré', bass: 38, v: [46, 50, 55, 58], mel: [[0, 65, 2], [2, 67, 1]] },
  { ch: 'Do m9', bass: 36, v: [43, 50, 51, 58], mel: [[0, 70, 1], [1, 75, 1], [2, 74, 1]] },
  { ch: 'La♭ 7M♯11', bass: 44, v: [51, 55, 60, 62], mel: [[0, 75, 3]], peak: true },
  { ch: 'Si♭ sus(9)', bass: 34, v: [41, 48, 51, 53], mel: [[0, 74, 1], [1, 72, 1], [2, 70, 1]], peak: true },
  { ch: 'Mi♭/Sol', bass: 43, v: [51, 55, 58, 63], mel: [[0, 70, 2], [2, 68, 1]] },
  { ch: 'La♭/Si♭', bass: 34, v: [44, 48, 51, 56], mel: [[0, 68, 1], [1, 67, 1], [2, 65, 1]] },
  { ch: 'Mi♭(9)', bass: 39, v: [46, 53, 55, 58], mel: [[0, 67, 3]], end: true },
];

// la fin : le motif, ralenti, puis — enfin — il se pose
export const CODA = [
  { ch: 'La♭ 7M', bass: 44, v: [51, 55, 58, 60], mel: [[0, 63, 1.2], [1.3, 70, 1.2], [2.6, 68, 3]], slow: 1.25 },
  { ch: 'Si♭ sus', bass: 34, v: [41, 51, 53], mel: [[0.4, 65, 2.4]], slow: 1.35 },
  { ch: 'Mi♭', bass: 39, v: [46, 51, 55, 58], mel: [[1.4, 67, 6]], slow: 1.6, last: true },
];

// gamme des sons des gestes : mi♭ majeur pentatonique
export const SCALE = [51, 53, 55, 58, 60, 63, 65, 67, 70, 72, 75, 77, 79, 82, 84, 87];
