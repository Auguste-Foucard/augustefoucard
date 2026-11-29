// Les 20 journées : récit d'ouverture, objectif narratif, événement (souvent avec un choix),
// et conséquences différées. `s` = sauvegarde ; `L` = niveau de corruption actuel (1..5).
// fx : effets sur les statistiques ; frags/stars : monnaies ; flag : marque mémorisée ; later : conséquence planifiée.

export const OBJECTIVE_TEXT = {
  pet: (n) => `Caresse-le ${n} fois`, feed: (n) => `Nourris-le ${n} fois`, play: (n) => `Joue avec lui ${n} fois`,
  sleep: () => 'Fais-le dormir', gift: (n) => (n > 1 ? `Offre-lui ${n} cadeaux` : 'Offre-lui un cadeau'), reassure: (n) => (n > 1 ? `Rassure-le ${n} fois` : 'Rassure-le'),
  anomaly: (n) => `Trouve ${n} anomalie${n > 1 ? 's' : ''}`, power: (n) => (n > 1 ? `Utilise ${n} pouvoirs` : 'Utilise un pouvoir surnaturel'),
  care: (n) => `Fais ${n} gestes bienveillants`, any: (n) => `Passe ${n} moments avec lui`,
};

const pickL = (L, map) => { for (let l = L; l >= 1; l--) if (map[l]) return map[l]; return map[1]; };

export const DAYS = [
  null,
  { // 1
    title: 'La boîte', obj: { type: 'pet', n: 3, stars: 10, frags: 0 },
    intro: () => 'Une petite boîte tiède t\'attendait devant la porte. Dedans, quelque chose respire. Deux grands yeux s\'ouvrent et te regardent.',
    greet: ['Bonjour…?', 'C\'est toi qui vas t\'occuper de moi ?'],
    hint: 'Frotte-le du doigt pour le caresser. Touche les boutons en bas pour t\'occuper de lui.',
  },
  { // 2
    title: 'Premiers jeux', obj: { type: 'play', n: 2, stars: 12, frags: 1 }, souvenir: true,
    intro: (s) => `${s.name} t'attendait près de la porte. Il a dormi en boule, la tête sur la balle.`,
    greet: ['Tu es revenu !', 'On joue ensemble ?'],
    event: { at: 3, id: 'glow', title: 'Sous le lit', text: 'Une lueur violette clignote sous le lit. Quand tu t\'approches, elle s\'éteint… et laisse un éclat noir, froid comme une bille.',
      choices: [{ label: 'Ramasser l\'éclat', frags: 4, flag: 'firstShard', say: 'C\'était quoi, ça ?' }] },
    hint: 'Les anomalies apparaissent dans la chambre. Touche-les pour récolter des Fragments d\'ombre.',
  },
  { // 3
    title: 'Le murmure', obj: { type: 'anomaly', n: 2, stars: 10, frags: 2 },
    intro: (s) => `Cette nuit, quelqu'un a chuchoté ton prénom. Ce n'était pas ${s.name}.`,
    greet: ['J\'ai entendu un bruit cette nuit…', 'Tu as entendu, toi aussi ?'],
    event: { at: 0, id: 'voice', title: 'Une voix', text: '« Je peux t\'apprendre des choses. Des petites choses. Pour le rendre… plus intéressant. » La voix vient de l\'ombre, sous le lit.',
      choices: [
        { label: 'Écouter la voix', frags: 8, flag: 'listened', fx: { corruption: 3 }, say: 'Tu parles à qui… ?' },
        { label: 'Refuser', fx: { trust: 5 }, flag: 'refused', later: { in: 4, id: 'voiceBack' }, say: 'J\'aime bien quand tu restes avec moi.' },
      ] },
  },
  { // 4
    title: 'Arc-en-ciel', obj: { type: 'gift', n: 1, stars: 14, frags: 1 },
    intro: (s, L) => pickL(L, { 1: `${s.name} a trouvé des crayons. Il veut te montrer quelque chose.`, 2: `${s.name} a dessiné toute la nuit. Il n'a pas voulu dire quoi.` }),
    greet: ['J\'ai fait un dessin !', 'Tu veux voir ?'],
    event: { at: 2, id: 'drawing', title: 'Le dessin', text: (s, L) => (L < 2 ? 'Un grand soleil jaune, une maison, et vous deux qui vous tenez la patte. Il l\'accroche au mur, très fier.' : 'Un soleil gris. Vous deux. Mais il t\'a dessiné très grand, et lui tout petit.'),
      choices: [{ label: 'Le féliciter', fx: { happy: 10, affection: 6 }, stars: 5, flag: 'drawing', say: 'C\'est nous deux !' }] },
  },
  { // 5
    title: 'L\'orage', obj: { type: 'reassure', n: 1, stars: 12, frags: 1 }, souvenir: true, weather: 'rain',
    intro: () => 'Le ciel est noir depuis le matin. Au premier coup de tonnerre, il a sauté sous les coussins.',
    greet: ['Le ciel fait du bruit…', 'Tu restes là, hein ?'],
    event: { at: 1, id: 'storm', title: 'Le tonnerre', text: 'Un éclair blanc. La chambre tremble. Il se cache les yeux avec ses petites pattes.',
      choices: [
        { label: 'Le prendre contre toi', fx: { fear: -18, trust: 8, affection: 6 }, flag: 'stormHug', say: 'Ton cœur fait boum, comme le mien.' },
        { label: 'Le laisser se débrouiller', fx: { fear: 14, trust: -6 }, frags: 4, flag: 'stormAlone', later: { in: 3, id: 'stormMemory' }, say: '…' },
      ] },
  },
  { // 6
    title: 'La question', obj: { type: 'feed', n: 3, stars: 14, frags: 1 },
    intro: (s) => `${s.name} est assis bien droit. Il a l'air d'avoir réfléchi très fort.`,
    greet: ['J\'ai une question.', 'Je peux te demander un truc ?'],
    event: { at: 0, id: 'why', title: 'Pourquoi ?', text: '« Pourquoi tu es là ? Pourquoi tu t\'occupes de moi ? »',
      choices: [
        { label: '« Parce que je tiens à toi. »', fx: { affection: 10, trust: 6 }, flag: 'love', say: 'Moi aussi je tiens à toi. Très fort.' },
        { label: '« Pour voir ce qui va se passer. »', fx: { corruption: 4, trust: -4 }, frags: 4, flag: 'curious', say: 'Ah. D\'accord. Je vais essayer d\'être intéressant.' },
      ] },
  },
  { // 7
    title: 'Le retour', obj: { type: 'any', n: 6, stars: 15, frags: 2 },
    intro: (s) => (s.flags.listened ? 'La voix est revenue. Elle te remercie. Elle dit que tu apprends vite.' : 'Il fait froid ce matin. Quelque chose a gratté sous le lit toute la nuit.'),
    greet: ['Tu as bien dormi, toi ?', 'Il y avait du bruit sous le lit.'],
    event: { at: 2, id: 'gift', title: 'Un paquet', text: 'Un paquet noué d\'un ruban noir est posé sur l\'oreiller. Une étiquette : « Pour toi. Utilise-le sur lui. »',
      choices: [
        { label: 'L\'ouvrir', frags: 10, fx: { corruption: 2 }, flag: 'package', say: 'C\'est pour moi ?' },
        { label: 'Le jeter par la fenêtre', fx: { trust: 4, affection: 3 }, flag: 'thrown', say: 'Tu as bien fait. Il sentait l\'orage.' },
      ] },
  },
  { // 8
    title: 'Souvenirs', obj: { type: 'sleep', n: 1, stars: 12, frags: 1 }, souvenir: true,
    intro: (s) => `${s.name} regarde la boîte dans laquelle il est arrivé. Il a mis dedans tout ce qu'il aime.`,
    greet: ['Tu te souviens de notre premier jour ?'],
    memoryDay: true,
  },
  { // 9
    title: 'Le miroir', obj: { type: 'anomaly', n: 3, stars: 15, frags: 3 }, mirror: true,
    intro: () => 'Le Bazar étrange a ouvert ses portes, quelque part entre deux pages de la boutique. Il vend des choses qui n\'existent pas.',
    greet: ['Il y a une nouvelle boutique… elle sent la bougie.'],
    event: { at: 3, id: 'reflection', title: 'Le reflet', text: (s, L) => (L < 2 ? `${s.name} fait des grimaces devant la vitre. Son reflet rit avec un petit temps de retard.` : `${s.name} fixe la vitre sans bouger. Son reflet, lui, sourit.`),
      choices: [{ label: 'Rester avec lui', fx: { trust: 4 }, say: (s, L) => (L < 3 ? 'C\'est moi, ça ?' : 'Ce n\'est pas moi dans la vitre.') }] },
  },
  { // 10
    title: 'Dix jours', obj: { type: 'play', n: 3, stars: 20, frags: 2 },
    intro: (s) => `Cela fait dix jours que ${s.name} est là. Il a mis un chapeau en papier.`,
    greet: ['C\'est notre fête !', 'Dix jours ! C\'est beaucoup, dix ?'],
    event: { at: 1, id: 'party', title: 'La fête', text: 'Il veut souffler des bougies. Sur la table, il y a un gâteau… et une petite boîte noire que tu n\'as pas posée là.',
      choices: [
        { label: 'Le gâteau', stars: -10, fx: { happy: 20, affection: 8 }, flag: 'cake', say: 'Le meilleur jour de toute ma vie !' },
        { label: 'La boîte noire', frags: 12, fx: { corruption: 8, happy: 4 }, flag: 'blackbox', later: { in: 2, id: 'boxOpen' }, say: 'Elle est froide… et elle fait tic-tac.' },
      ] },
  },
  { // 11
    title: 'Les jouets', obj: { type: 'gift', n: 1, stars: 18, frags: 2 }, souvenir: true,
    intro: (s, L) => pickL(L, { 1: 'Les jouets ont changé de place pendant la nuit. Il dit que c\'est lui. Il ment très mal.', 3: 'Les jouets se sont tous tournés vers le lit pendant la nuit. Personne ne les a touchés.' }),
    greet: ['C\'est pas moi qui ai bougé les jouets.'],
  },
  { // 12
    title: 'Insomnie', obj: { type: 'reassure', n: 2, stars: 16, frags: 2 },
    intro: (s) => `${s.name} n'a pas fermé l'œil. Il dit que quelque chose l'appelle dans ses rêves.`,
    greet: ['Je ne veux plus dormir.', 'Il y a quelqu\'un dans mes rêves.'],
    event: { at: 0, id: 'nightmare', title: 'Le cauchemar', text: '« Est-ce que les monstres existent ? » demande-t-il, tout bas.',
      choices: [
        { label: 'Chanter une berceuse', fx: { fear: -20, trust: 6, energy: 10 }, flag: 'lullaby', song: true, say: 'Encore… chante encore…' },
        { label: '« Oui. Et ils sont tout près. »', fx: { fear: 16, corruption: 6 }, frags: 6, flag: 'monsters', say: 'Tout près… comme toi ?' },
      ] },
  },
  { // 13
    title: 'La fenêtre', obj: { type: 'anomaly', n: 3, stars: 18, frags: 3 }, weather: 'fog',
    intro: () => 'Ce matin, il n\'y a plus rien derrière la fenêtre. Juste un brouillard blanc, très doux.',
    greet: ['Est-ce qu\'il y a encore quelqu\'un dehors ?'],
  },
  { // 14
    title: 'Le dessin', obj: { type: 'pet', n: 6, stars: 18, frags: 2 }, souvenir: true,
    intro: (s, L) => pickL(L, { 1: 'Le dessin du mur a pris de nouvelles couleurs. Il y a ajouté des fleurs.', 2: 'Quelqu\'un a colorié le soleil du dessin en gris.', 4: 'Sur le dessin, il n\'y a plus que deux grands yeux.' }),
    greet: ['Tu aimes toujours mon dessin ?'],
  },
  { // 15
    title: 'Le pacte', obj: null,
    intro: () => 'La voix ne chuchote plus. Elle parle fort, maintenant, et elle connaît ton nom.',
    greet: ['Ne l\'écoute pas…', 'Il y a quelqu\'un d\'autre ici.'],
    event: { at: 0, id: 'pact', title: 'Le pacte', text: '« Laisse-moi entrer en lui. Tu auras tout ce que tu veux. Personne n\'aura jamais rien vu d\'aussi beau. »',
      choices: [
        { label: 'Accepter le pacte', frags: 25, fx: { corruption: 20, fear: 10, trust: -10 }, flag: 'pact', say: 'Ça brûle… c\'est normal… ?' },
        { label: 'Briser le lien', fx: { corruption: -10, trust: 10, affection: 6 }, frags: -8, flag: 'broke', say: 'Elle est partie ? Pour de vrai ?' },
      ] },
  },
  { // 16
    title: 'Silence', obj: { type: 'feed', n: 2, stars: 16, frags: 2 }, silence: true,
    intro: (s) => `Plus aucun bruit. Même la boîte à musique s'est tue. ${s.name} te regarde comme s'il attendait que tu parles en premier.`,
    greet: ['…', 'Tu entends ? Il n\'y a plus rien.'],
  },
  { // 17
    title: 'Fêlures', obj: { type: 'any', n: 8, stars: 20, frags: 3 }, souvenir: true,
    intro: (s, L) => (L >= 3 ? 'Des fissures lumineuses courent sur les murs, comme des veines.' : 'Une petite fissure est apparue au plafond. Elle a la forme d\'un sourire.'),
    greet: ['Le mur a fait crac cette nuit.'],
  },
  { // 18
    title: 'Avant toi', obj: { type: 'play', n: 2, stars: 18, frags: 2 },
    intro: (s) => `${s.name} a trouvé un vieux ruban au fond de la boîte. Ce n'est pas le tien.`,
    greet: ['Avant toi… il y avait quelqu\'un d\'autre.'],
    event: { at: 2, id: 'before', title: 'Avant', text: '« Avant toi, il y avait quelqu\'un d\'autre. Il était gentil, au début. Après il n\'est plus venu. Toi, tu reviendras ? »',
      choices: [
        { label: '« Toujours. »', fx: { trust: 10, affection: 8 }, flag: 'promise', say: 'Promis promis ?' },
        { label: 'Ne rien répondre', fx: { trust: -8, fear: 8 }, flag: 'silent', say: 'D\'accord. J\'ai compris.' },
      ] },
  },
  { // 19
    title: 'Veille', obj: { type: 'care', n: 4, stars: 20, frags: 3 }, souvenir: true,
    intro: (s, L) => pickL(L, { 1: `Demain, c'est le vingtième jour. ${s.name} a préparé un petit discours.`, 3: 'Demain, c\'est le vingtième jour. Il n\'a pas mangé.', 5: 'Demain, c\'est le vingtième jour. Il attend. Il a l\'air de savoir quelque chose.' }),
    greet: ['Est-ce que tout redeviendra comme avant ?'],
  },
  { // 20
    title: 'Le dernier jour', obj: null, final: true,
    intro: (s, L) => pickL(L, { 1: 'Vingt jours. La lumière est dorée. Quelque chose va changer, tu le sens.', 3: 'Vingt jours. La chambre a l\'air plus petite. Ou c\'est lui qui a grandi.', 5: 'Vingt jours. Il est assis au centre de la chambre. Il te regarde. Il n\'a plus besoin de cligner des yeux.' }),
    greet: ['C\'est aujourd\'hui, hein ?', 'Reste encore un peu.'],
    hint: 'Profite de cette dernière journée. Quand tu la termineras, l\'histoire trouvera sa fin.',
  },
];

/** Conséquences différées : elles se déclenchent au début d'un jour futur. */
export const LATER = {
  voiceBack: { title: 'Elle insiste', text: '« Tout le monde finit par écouter. » La voix est revenue, plus près. Elle a laissé un éclat sur l\'oreiller.', frags: 5, say: 'Elle a dit ton prénom…' },
  stormMemory: { title: 'Il se souvient', text: (s) => `${s.name} sursaute dès qu'une porte claque. Depuis l'orage, il dort les yeux ouverts.`, fx: { fear: 8 }, say: 'Tu n\'étais pas là quand le ciel a crié.' },
  boxOpen: { title: 'Tic-tac', text: 'La boîte noire s\'est ouverte toute seule. Elle était vide. Mais depuis, son ombre a deux secondes de retard.', fx: { corruption: 5, fear: 6 }, frags: 4, say: 'Mon ombre ne m\'écoute plus.' },
  giftBack: { title: 'Un cadeau pour toi', text: (s) => `${s.name} a caché quelque chose sous son coussin : un caillou rond, poli, en forme de cœur. Pour toi.`, stars: 15, fx: { affection: 4 }, say: 'C\'est pour toi ! Je l\'ai trouvé tout seul.' },
  potionEcho: { title: 'Le reflet', text: (s) => `${s.name} s'est regardé longtemps dans la vitre ce matin. Il ne dit rien sur sa nouvelle couleur.`, fx: { happy: -4 }, say: 'Je ne me reconnais plus très bien.' },
  forgotten: { title: 'Des trous', text: (s) => `${s.name} cherche quelque chose depuis le matin. Il ne sait plus quoi.`, fx: { trust: -3 }, say: 'Est-ce qu\'on se connaît depuis longtemps ?' },
  neglect: { title: 'Il a attendu', text: (s) => `${s.name} t'a attendu près de la porte toute la journée d'hier. Il s'est endormi là.`, fx: { trust: -6, happy: -6 }, say: 'Tu es revenu… j\'ai cru que…' },
};

/** Les 7 souvenirs cachés : fragments d'une histoire plus ancienne (fin secrète). */
export const SOUVENIR_TEXTS = [
  'Un dessin d\'enfant : une boîte, et dedans, deux grands yeux. Au dos : « Pour mon petit monstre ».',
  'Une photo floue. Une chambre exactement comme celle-ci. Quelqu\'un tient une boîte entre ses mains.',
  'Un ruban délavé. Il a ton odeur. Pourtant tu ne l\'as jamais vu.',
  'Une page de journal : « Jour 20. Il me regarde différemment. Il a grandi. Moi, j\'ai rapetissé. »',
  'Un dessin : la créature, immense, penchée sur une toute petite boîte. Dans la boîte, quelqu\'un lui fait coucou.',
  'Une clé minuscule. Gravé dessus : « Le miroir se souvient de qui était dans la boîte. »',
  'Un mot, de ta propre écriture : « Ne regarde pas dans le miroir. Ou regarde, si tu veux savoir. »',
];
