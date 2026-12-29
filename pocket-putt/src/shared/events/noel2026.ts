/** Christmas Golf Festival : du déploiement au 17 janvier 2027 à 23 h 59, heure de Paris. */
import type { Course, V } from '../course.ts';
import type { EventDef } from '../events.ts';

const box = (x: number, y: number, w: number, h: number): V[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const oct = (x0: number, y0: number, x1: number, y1: number, k: number): V[] => [[x0 + k, y0], [x1 - k, y0], [x1, y0 + k], [x1, y1 - k], [x1 - k, y1], [x0 + k, y1], [x0, y1 - k], [x0, y0 + k]];
const NIGHT = { bg: '#1f4a45', bg2: '#1a403c', g1: '#5fa562', g2: '#569a59' };
const CANDY = { edge: '#e6464c', edgeTop: '#fff6ee', edgeDark: '#8f2530' };

/** Repère visuel commun : à l'intérieur des bordures, le blanc bombé (neige épaisse) freine et le bleu pâle (glace) glisse. La neige décorative reste toujours dehors. */
const courses: Course[] = [
  {
    id: 'xvillage', name: 'Le Village Enneigé', theme: 'neige', diff: 2, limit: 90,
    tip: 'La grande boule de neige traverse la rue. Passe juste derrière elle.',
    outline: oct(20, 20, 340, 580, 34), tee: [60, 490, 212, 72], start: [180, 544], hole: [284, 82],
    pal: { props: ['snowpine', 'chalet', 'snowman', 'snowpine', 'lamp'] },
    grounds: [{ s: 'snow', poly: [[20, 296], [84, 288], [98, 330], [84, 378], [20, 386]] }, { s: 'snow', circle: [222, 176, 30] }, { s: 'snow', poly: [[340, 446], [292, 456], [284, 500], [340, 520]] }],
    solids: [{ p: box(66, 408, 84, 62), look: 'house' }, { p: box(214, 384, 76, 58), look: 'house' }, { p: box(116, 232, 80, 60), look: 'house' }, { p: box(272, 214, 68, 60), look: 'house' }, { p: box(64, 104, 72, 58), look: 'house' }],
    bars: [{ a: [238, 54], b: [238, 108], r: 5, m: 'candy' }],
    movers: [{ k: 'slide', a: [46, 338], b: [46, 338], r: 14, move: [268, 0], period: 5, look: 'snowball' }],
  },
  {
    id: 'xlac', name: 'Le Lac Gelé', theme: 'neige', diff: 3, limit: 95,
    tip: 'Tout glisse, sauf l’îlot de neige au centre. Il peut servir de frein… ou de piège.',
    outline: oct(20, 20, 340, 580, 84), tee: [104, 520, 152, 44], start: [180, 548], hole: [180, 88],
    pal: { ...CANDY, props: ['snowpine', 'snowpine', 'lamp', 'snowman'] },
    grounds: [
      { s: 'ice', rect: [20, 64, 320, 446] }, { s: 'grass', circle: [180, 88, 34] }, { s: 'snow', circle: [180, 300, 50] },
      { s: 'water', poly: [[20, 206], [84, 218], [112, 240], [88, 262], [20, 262]] }, { s: 'water', poly: [[340, 338], [276, 350], [248, 372], [272, 394], [340, 394]] },
    ],
    bars: [{ a: [118, 134], b: [152, 148], r: 5, m: 'candy' }, { a: [242, 134], b: [208, 148], r: 5, m: 'candy' }],
    movers: [{ k: 'spin', c: [180, 300], len: 88, r: 5, arms: 2, period: 7, look: 'candy' }],
    bumps: [{ x: 74, y: 440, r: 13, m: 'rubber', look: 'ornament' }, { x: 288, y: 176, r: 13, m: 'rubber', look: 'ornament' }],
  },
  {
    id: 'xatelier', name: 'L’Atelier des Lutins', theme: 'usine', diff: 4, limit: 105,
    tip: 'Deux portes s’ouvrent en cadence : enchaîne-les et tu évites tout le tapis roulant.',
    outline: oct(20, 20, 340, 580, 18), tee: [36, 444, 128, 118], start: [92, 536], hole: [274, 84],
    pal: { bg: '#9a5f3c', bg2: '#8c5535', g1: '#7fbf7a', g2: '#74b370', edge: '#c0563c', edgeTop: '#f0b26c', edgeDark: '#6d2e22', props: ['giftpile', 'crate', 'gear', 'giftpile'] },
    solids: [{ p: box(20, 408, 42, 16), look: 'gift' }, { p: box(124, 408, 128, 16), look: 'gift' }, { p: box(108, 214, 130, 16), look: 'gift' }, { p: box(302, 214, 38, 16), look: 'gift' }],
    forces: [{ k: 'belt', rect: [124, 286, 216, 60], dir: [-1, 0], f: 85 }],
    movers: [
      { k: 'gate', a: [66, 416], b: [120, 416], r: 5, period: 3.6, open: 1.5, look: 'garland' }, { k: 'gate', a: [242, 222], b: [298, 222], r: 5, period: 3.6, open: 1.3, phase: 0.62, look: 'garland' },
      { k: 'slide', a: [180, 176], b: [180, 176], r: 13, move: [0, -108], period: 3.4, look: 'gift' }, { k: 'slide', a: [216, 316], b: [216, 316], r: 12, move: [90, 0], period: 4.4, look: 'gift' },
    ],
    bumps: [{ x: 196, y: 500, r: 16, look: 'gift' }, { x: 64, y: 320, r: 13, m: 'rubber', look: 'ornament' }, { x: 320, y: 480, r: 12, m: 'rubber', look: 'ornament' }],
  },
  {
    id: 'xforet', name: 'La Forêt Illuminée', theme: 'foret', diff: 3, limit: 95,
    tip: 'Le sentier de glace file entre les sapins. Entre droit, et doucement.',
    outline: [[60, 20], [300, 20], [340, 60], [340, 540], [300, 580], [60, 580], [20, 540], [20, 60]], tee: [60, 496, 240, 64], start: [180, 548], hole: [84, 78],
    pal: { ...NIGHT, props: ['pine', 'litpine', 'pine', 'lamp', 'snowpine'] },
    grounds: [
      { s: 'ice', poly: [[232, 404], [268, 388], [192, 174], [156, 190]] },
      { s: 'snow', poly: [[20, 248], [74, 244], [92, 296], [80, 388], [20, 400]] }, { s: 'snow', poly: [[340, 196], [286, 206], [268, 268], [340, 292]] },
    ],
    bumps: [[112, 434, 24], [262, 456, 22], [172, 344, 22], [306, 340, 22], [124, 238, 20], [234, 212, 20], [164, 128, 18], [292, 112, 20], [44, 166, 16]].map(([x, y, r]) => ({ x, y, r, look: 'xtree' as const })),
    movers: [{ k: 'slide', a: [52, 204], b: [52, 204], r: 12, move: [72, -96], period: 4.6, look: 'snowball' }],
  },
  {
    id: 'xmarche', name: 'Le Marché de Noël', theme: 'chateau', diff: 4, limit: 105,
    tip: 'Le manège tourne sans fin. Par l’allée de droite, un bon rebond sur le sucre d’orge suffit.',
    outline: oct(20, 20, 340, 580, 26), tee: [44, 494, 212, 66], start: [70, 540], hole: [298, 72],
    pal: { ...CANDY, bg: '#a98067', bg2: '#9d755d', g1: '#8bcf57', g2: '#7ec44c', props: ['stall', 'litpine', 'lamp', 'giftpile'] },
    solids: [{ p: box(112, 440, 92, 40), look: 'stall' }, { p: box(20, 344, 76, 40), look: 'stall' }, { p: box(272, 330, 68, 40), look: 'stall' }, { p: box(74, 168, 78, 40), look: 'stall' }, { p: box(210, 108, 64, 34), look: 'stall' }],
    grounds: [{ s: 'snow', circle: [298, 478, 30] }, { s: 'snow', poly: [[20, 220], [62, 226], [66, 276], [20, 292]] }],
    movers: [{ k: 'spin', c: [182, 296], len: 52, r: 6, arms: 3, period: 5.4, look: 'candy' }],
    bumps: [{ x: 250, y: 214, r: 13, m: 'rubber', look: 'ornament' }, { x: 116, y: 76, r: 13, m: 'rubber', look: 'ornament' }, { x: 320, y: 262, r: 11, look: 'gift' }],
  },
  {
    id: 'xmontagne', name: 'La Montagne du Père Noël', theme: 'montagne', diff: 5, limit: 115,
    tip: 'La passerelle du milieu est étroite mais mène droit au trou. Le pont de gauche est plus sûr.',
    outline: oct(20, 20, 340, 580, 50), tee: [76, 480, 208, 80], start: [180, 546], hole: [180, 84],
    pal: { bg: '#dce8ee', bg2: '#cbdbe4', edge: '#a8703f', edgeTop: '#e2b072', edgeDark: '#6b4527', liquid: '#2f86b8', liquid2: '#1f6d9c', props: ['snowpine', 'rock', 'snowpine', 'sleigh'] },
    grounds: [
      { s: 'snow', rect: [20, 330, 64, 130] }, { s: 'ice', rect: [288, 300, 52, 190] },
      { s: 'water', rect: [20, 222, 262, 50] }, { s: 'grass', rect: [40, 214, 38, 66], look: 'planks' }, { s: 'grass', rect: [166, 214, 28, 66], look: 'planks' },
    ],
    forces: [{ k: 'slope', rect: [104, 340, 164, 120], dir: [0, 1], f: 330 }, { k: 'slope', rect: [288, 222, 52, 240], dir: [0, 1], f: 60 }, { k: 'slope', rect: [70, 132, 220, 52], dir: [0, 1], f: 190 }],
    solids: [{ p: box(88, 330, 14, 130), m: 'stone' }, { p: box(270, 300, 14, 160), m: 'stone' }],
    movers: [{ k: 'slide', a: [128, 352], b: [128, 352], r: 14, move: [100, 92], period: 4.2, look: 'snowball' }],
    bumps: [{ x: 106, y: 88, r: 15, look: 'snowman' }, { x: 254, y: 88, r: 15, look: 'snowman' }],
  },
  {
    id: 'xcadeaux', name: 'Le Chemin des Cadeaux', theme: 'jardin', diff: 3, limit: 95,
    tip: 'Trois brèches alignées, un ruban de glace : le trou en un existe vraiment.',
    outline: [[20, 60], [60, 20], [340, 20], [340, 540], [300, 580], [20, 580]], tee: [36, 516, 230, 46], start: [64, 536], hole: [296, 72],
    pal: { ...CANDY, props: ['giftpile', 'bush', 'litpine', 'flower', 'giftpile'] },
    grounds: [{ s: 'ice', poly: [[90, 498], [112, 508], [282, 170], [260, 160]] }],
    solids: [
      ...[[20, 436, 74], [134, 436, 118], [108, 300, 60], [208, 300, 132], [20, 170, 118], [138, 170, 100]].map(([x, y, w]) => ({ p: box(x, y, w, 18), m: 'candy' as const, look: 'gift' as const })),
    ],
    bumps: [{ x: 296, y: 386, r: 15, look: 'gift' }, { x: 58, y: 236, r: 14, look: 'gift' }, { x: 176, y: 86, r: 14, m: 'rubber', look: 'ornament' }],
    movers: [{ k: 'slide', a: [60, 372], b: [60, 372], r: 12, move: [74, 0], period: 3.8, look: 'gift' }],
  },
  {
    id: 'xreveillon', name: 'Le Réveillon', theme: 'chateau', diff: 5, limit: 115,
    tip: 'La cheminée dépose la balle tout près du trou. Encore faut-il passer entre les aiguilles de l’horloge.',
    outline: oct(20, 20, 340, 580, 40), tee: [86, 488, 190, 72], start: [180, 544], hole: [180, 82],
    pal: { bg: '#6e2f3c', bg2: '#632936', g1: '#6fb06a', g2: '#65a561', edge: '#c08a3a', edgeTop: '#f2cc73', edgeDark: '#70481c', props: ['giftpile', 'litpine', 'candles', 'giftpile'] },
    solids: [{ p: box(90, 424, 58, 18), look: 'gift' }, { p: box(212, 424, 58, 18), look: 'gift' }],
    grounds: [{ s: 'snow', poly: [[340, 424], [298, 432], [288, 486], [340, 512]] }, { s: 'snow', circle: [52, 180, 26] }],
    movers: [
      { k: 'gate', a: [152, 433], b: [208, 433], r: 5, period: 3.2, open: 1.5, look: 'garland' }, { k: 'spin', c: [180, 262], len: 104, r: 5, arms: 2, period: 9, look: 'candy' }, { k: 'spin', c: [180, 262], len: 62, r: 6, arms: 1, period: -5, look: 'candy' },
    ],
    portals: [{ a: [52, 478], b: [306, 128], out: [-1, 0] }],
    bars: [{ a: [120, 126], b: [150, 134], r: 5, m: 'candy' }, { a: [240, 126], b: [210, 134], r: 5, m: 'candy' }],
    bumps: [{ x: 310, y: 330, r: 13, m: 'rubber', look: 'ornament' }, { x: 50, y: 330, r: 13, m: 'rubber', look: 'ornament' }],
  },
];

const ball = (id: string, name: string, rar: number, pat: EventDef['balls'][number]['pat'], c1: string, c2: string, desc: string) => ({ id, name, rar, pat, c1, c2, desc, st: {} });
export const NOEL: EventDef = {
  id: 'noel2026', name: 'Christmas Golf Festival', intro: 'Huit parcours d’hiver, des balles à collectionner et un tournoi de Noël.', tour: 'Tournoi de Noël',
  start: Date.UTC(2026, 11, 27, 23), end: Date.UTC(2027, 0, 17, 22, 59, 59), mix: [0.2, 0.1], music: 'noel', flakes: true, courses,
  deco: { props: ['giftpile', 'litpine', 'candycane', 'giftpile'], lights: ['#ffd45e', '#ff6b5e', '#7fe08a', '#7cc8ff'], dust: '#f7fbff' },
  balls: [
    ball('xneige', 'Boule de neige', 0, 'snow', '#f4faff', '#c3dcec', 'Roulée à la main, jamais fondue.'), ball('xnoel', 'Boule de Noël', 1, 'bauble', '#d8343c', '#ffe08a', 'Décrochée du plus haut sapin.'),
    ball('xepices', 'Pain d’épices', 0, 'ginger', '#b56d35', '#fff4e2', 'Encore tiède. Ne pas croquer.'), ball('xrenne', 'Renne', 1, 'deer', '#9a6238', '#e23f45', 'Son nez éclaire le chemin.'),
    ball('xpere', 'Père Noël', 2, 'santa', '#d8343c', '#ffffff', 'Il passe par tous les trous.'), ball('xetoile', 'Étoile dorée', 3, 'gold', '#f2b92e', '#fff3bf', 'Celle qui trône tout en haut.'), ball('xcadeau', 'Cadeau légendaire', 3, 'gift', '#7a3fb5', '#ffd45e', 'Personne ne sait ce qu’il contient.'),
  ],
  avatars: {
    xbonhomme: ['#7cc0e8', '<circle cx="20" cy="30" r="10" fill="#fff"/><circle cx="20" cy="17" r="7.500" fill="#fff"/><path d="M12 11h16M15 11V4h10v7" fill="#2b2a33"/><path d="M20 17l7 2-7 1z" fill="#ee8a3a"/><circle cx="17.500" cy="15" r=".8" fill="#2b2a33"/><circle cx="22.500" cy="15" r=".8" fill="#2b2a33"/><path d="M13 23c4 2 10 2 14 0" stroke="#e23f45" stroke-width="3"/>'],
    xsapin: ['#2d3a66', '<path d="M20 5l7 9h-3l6 8h-4l7 9H7l7-9h-4l6-8h-3z" fill="#3f9d5a"/><rect x="17" y="31" width="6" height="5" fill="#8a5a3b"/><g stroke="none"><circle cx="18" cy="16" r="1.500" fill="#ffd45e"/><circle cx="23" cy="21" r="1.500" fill="#ff6b5e"/><circle cx="15" cy="26" r="1.500" fill="#7cc8ff"/><circle cx="25" cy="28" r="1.500" fill="#ffd45e"/></g><path d="M20 2l1.200 2.500 2.800.3-2 1.900.5 2.700L20 8l-2.500 1.400.5-2.700-2-1.900 2.800-.3z" fill="#ffd45e" stroke-width="1"/>'],
    xrenne: ['#c94a45', '<path d="M12 14C6 12 6 7 7 4M9 10L4 9M28 14c6-2 6-7 5-10M31 10l5-1" stroke-width="2.600"/><path d="M11 17c0-5 4-7 9-7s9 2 9 7c0 8-4 17-9 17s-9-9-9-17z" fill="#b57a48"/><circle cx="16" cy="19" r="1.500" fill="#2b2a33"/><circle cx="24" cy="19" r="1.500" fill="#2b2a33"/><circle cx="20" cy="28" r="3.800" fill="#ff4a45"/>'],
  },
  trails: { xflocons: { name: 'Flocons', colors: ['#ffffff', '#bfe4f7'] }, xsucre: { name: 'Sucre d’orge', colors: ['#e6464c', '#ffffff'] }, xguirlande: { name: 'Guirlande', colors: ['#ffd45e', '#ff6b5e', '#7fe08a', '#7cc8ff'] } },
  victories: { xneige: { name: 'Bourrasque', kind: 'snow', colors: ['#ffffff', '#cfeaf8'] }, xlumieres: { name: 'Illuminations', kind: 'lights', colors: ['#ffd45e', '#ff6b5e', '#7fe08a', '#7cc8ff'] }, xcadeaux: { name: 'Pluie de cadeaux', kind: 'gifts', colors: ['#d8343c', '#3f9d5a', '#7a3fb5', '#2f86d6'] } },
  track: [
    { pts: 5, r: { ball: 'xneige' } }, { pts: 15, r: { avatar: 'xbonhomme' } }, { pts: 30, r: { ball: 'xnoel' } }, { pts: 45, r: { trail: 'xflocons' } }, { pts: 65, r: { ball: 'xepices' } }, { pts: 85, r: { title: 'Lutin du green' } }, { pts: 105, r: { ball: 'xrenne' } },
    { pts: 130, r: { victory: 'xneige' } }, { pts: 155, r: { ball: 'xpere' } }, { pts: 185, r: { trail: 'xguirlande' } }, { pts: 215, r: { ball: 'xetoile' } }, { pts: 255, r: { victory: 'xlumieres' } }, { pts: 300, r: { ball: 'xcadeau' } },
  ],
  missions: [
    { id: 'win5', name: 'Gagne 5 parties sur des terrains enneigés', key: 'evwin', goal: 5, r: { trail: 'xsucre', coins: 200 } }, { id: 'duo3', name: 'Remporte 3 parties en 2v2', key: 'duowin', goal: 3, r: { avatar: 'xsapin', coins: 200 } },
    { id: 'hio1', name: 'Réussis un trou en un coup', key: 'hio', goal: 1, r: { avatar: 'xrenne', coins: 150 } }, { id: 'tour1', name: 'Remporte le tournoi de Noël', key: 'evtour', goal: 1, r: { title: 'Champion du réveillon', gems: 15 } },
    { id: 'balls7', name: 'Débloque les 7 balles de l’événement', key: 'evballs', goal: 7, r: { victory: 'xcadeaux', title: 'Légende de Noël', gems: 30 } },
  ],
};
