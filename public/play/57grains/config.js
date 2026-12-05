/* ==========================================================================
   57 GRAINS — « Chaque grain compte »
   Fichier de configuration unique du prototype.

   Pour adapter l'expérience à un autre commerce, on ne modifie QUE ce fichier
   (textes, palette, durée, objectif, récompense, sons). Le mode commerçant
   (/commercant/) permet de prévisualiser ces réglages sans toucher au code :
   ses modifications restent dans le navigateur (localStorage) et peuvent être
   exportées sous forme d'un nouveau fichier config.js.

   Prototype non officiel : aucune donnée personnelle n'est collectée et la
   récompense affichée est fictive.
   ========================================================================== */

export default {
  brand: {
    name: '57 Grains',
    // Logo typographique (recomposé pour la démo d'après le menu Atelier Matin).
    logo: { sup: '57', word: 'grains' },
    // Image de logo optionnelle (URL ou data:...). Remplace le logo typographique.
    logoImage: null,
    tagline: ['Coffee Shop', 'Cantine de', 'quartier'],
    address: ['57 rue', 'du Mont Cenis', 'Paris 18'],
    addressLine: '57 rue du Mont Cenis, Paris 18',
    instagram: '@57grains',
    // Nom de la petite mascotte originale du prototype (non officielle).
    mascot: 'Noisette',
  },

  game: {
    duration: 30, // secondes
    target: 57, // grains à récolter
    points: { bean: 1, special: 3, bonus: 5, treat: 3 },
    comboEvery: 5, // un combo tous les 5 objets attrapés d'affilée
    comboBonus: 2, // grains offerts à chaque palier de combo
    rushAt: 10, // dernières secondes : le rythme s'accélère légèrement
    // Équilibrage (objets / seconde et durée de chute en secondes).
    spawnRate: { start: 1.45, end: 2.7, rush: 3.0 },
    fallTime: { start: 2.3, end: 1.65, rush: 1.5 },
    mix: { special: 0.115, bonus: 0.055 },
    assist: true, // coup de pouce discret si le joueur est en retard
  },

  reward: {
    kicker: 'Pour vous',
    title: 'Un cookie offert',
    text: 'lors de votre prochaine visite.',
    item: 'cookie', // cookie | brownie | scone | cappuccino
    conditions: [
      'Valable une fois, sur présentation de ce ticket au comptoir.',
      'Offre soumise à l’accord du café.',
    ],
    disclaimer: 'Démonstration — récompense fictive, non utilisable.',
    code: 'N° 057 — DÉMO',
  },

  // Palette extraite du menu 57 Grains (Atelier Matin).
  palette: {
    paper: '#F6EDE7', // papier du menu
    cream: '#FBF6F1', // rehauts
    tint: '#ECDDD3', // aplat clair (verre, ombres portées)
    taupe: '#8C6C5F', // logo, textes, cadre
    ink: '#7A5E54', // trait des illustrations
    accent: '#A44737', // rouge tomette (touches rares)
    coffee: '#49372F', // brun café (grains)
  },

  sound: {
    enabled: true,
    ambience: true,
    volume: 0.85,
  },

  texts: {
    title: 'Chaque grain compte.',
    subtitle: ['57 grains.', '30 secondes.', 'À vous de jouer !'],
    play: 'C’est parti !',
    howto: 'Glissez le doigt pour déplacer le sachet',
    legend: { bean: 'grain', special: 'grain rare', bonus: 'sachet' },
    ready: 'Prêts ?',
    go: 'Partez !',
    winKicker: 'Bravo, vous avez moulu du bon grain !',
    winTitle: 'Chaque grain compte.',
    winLine: 'Et vous n’en avez pas perdu une miette !',
    failTitle: 'Encore quelques grains et on y est !',
    failLine: 'Plus que {n} grains. {mascot} y croit très fort.',
    replay: 'Rejouer',
    home: 'Accueil',
    savePdf: 'Ticket en PDF',
    savePdfLong: 'Enregistrer le ticket en PDF',
    savingPdf: 'Préparation…',
    savedPdf: 'Ticket enregistré',
    savePdfError: 'Réessayez',
    prototype: 'Prototype non officiel — PLAYSHOP',
  },
};
