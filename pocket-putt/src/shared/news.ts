/**
 * Notes de mise à jour, la plus récente en premier. Une entrée par version publiée, en français, et seulement ce qui a vraiment changé.
 * La construction de production refuse de publier un jeu modifié dont la version n'a pas avancé (scripts/build-edge.mjs).
 */
export interface Note { v: string; /** AAAA-MM-JJ */ date: string; title: string; /** nouvelles fonctionnalités */ feat?: Line[]; /** nouveau contenu */ more?: Line[]; /** jeu amélioré */ play?: Line[]; /** bugs corrigés */ fix?: Line[] }
/** Dessin (art.ts) et texte. */
export type Line = [string, string];
export const NOTES: Note[] = [
  { v: '2.7', date: '2026-12-29', title: 'Tes amis au bord du terrain',
    feat: [['friends', 'Quand tu observes un ami, ta tête apparaît au bord de son terrain, et tes messages s’affichent dans une bulle à côté.']] },
  { v: '2.6', date: '2026-12-29', title: 'À chacun sa balle',
    feat: [['mail', 'Le chat de la partie réunit joueurs et spectateurs : encourage un ami en direct pendant qu’il joue.'], ['friends', 'Les spectateurs sont signalés par un œil. Tu peux masquer leurs messages, ou les aperçus pendant le jeu.']],
    play: [['flag', 'Le pseudo de chaque joueur reste affiché près de sa balle, sans se superposer aux autres.'], ['spark', 'L’accueil est épuré : barre fine en haut, fiches plus basses et davantage d’espace.'], ['flag', 'Le paysage prend vie : nuages, drapeau au vent et végétation qui bouge doucement.'], ['friends', 'Les parties privées et les codes de salon se trouvent maintenant dans l’onglet Amis.']],
    fix: [['check', 'Sur iPhone, toutes les balles pouvaient prendre l’apparence de la tienne. Chaque joueur montre maintenant sa vraie balle.'], ['check', 'Une balle en cours de placement reste visible après une coupure ou quand un spectateur arrive.']] },
  { v: '2.4', date: '2026-12-29', title: 'Coffres et prestige',
    feat: [['chest', 'Six coffres : bois, cuivre, émeraude, améthyste, royal et obsidienne. Chaque victoire peut donner n’importe lequel.'], ['spark', 'Une nouvelle balle se dévoile pas à pas : couvercle, silhouette, aura de sa rareté, puis apparition.'], ['cup', 'Prestige : six cadres permanents pour ton portrait, ouverts par ton record Elo et tes exploits. Aucun avantage en jeu.']],
    play: [['target', 'Le bouton Jouer change de matière avec ton classement, du métal argenté à l’énergie royale.'], ['podium', 'Les emblèmes gagnent des reflets, des étincelles et des anneaux d’énergie à mesure que tu montes.'], ['chest', 'L’écran de fin montre le coffre que tu as vraiment gagné. Les vraies chances de chaque coffre se consultent dans ta collection.'], ['duel', 'Avant un match, les joueurs prestigieux entrent avec une bordure animée.']] },
  { v: '2.3', date: '2026-12-29', title: 'Des balles qui ont du caractère',
    feat: [['spark', 'Chaque balle a maintenant son propre effet de déplacement : discret sur un petit coup, intense sur un tir puissant, avec des éclats à chaque rebond.'], ['gem', 'Nouvelle rareté, Ancestrale : trois collections, Ténèbres, Glace et Feu.']],
    more: [['bag', '20 nouvelles balles, dont 6 ancestrales : Kintsugi, Vitrail, Méduse, Opale, Phénix…']],
    play: [['target', 'La fiche d’une balle la montre en mouvement.'], ['coin', 'La boutique de traînées disparaît. Tout ce que tu y avais dépensé t’est rendu, en pièces et en diamants.'], ['friends', 'Avatar, titre et animation de victoire se choisissent maintenant dans ton profil.'], ['duel', 'Les joueurs virtuels ont chacun leur collection, plus prestigieuse avec le niveau. Jamais deux balles identiques face à face.']] },
  { v: '2.2', date: '2026-12-29', title: 'Visée nette, parties courtes',
    play: [['target', 'Le trait de visée garde toute sa longueur, même face à un mur ou à un obstacle. Un petit anneau montre le choc prévu.'], ['cup', 'Trois manches au maximum, dans tous les modes. À égalité après deux manches, le tie-break décide.'], ['flag', 'Trois repères en haut de l’écran suivent les manches : la couleur du gagnant, ou gris pour une manche nulle.'], ['target', 'Tie-break : toujours un gagnant. Si toutes les balles tombent à l’eau, celle tombée le plus près du centre l’emporte.']],
    fix: [['check', 'Le trait ne raccourcit plus quand un obstacle est proche de la balle.'], ['check', 'Une suite de manches nulles ne peut plus prolonger une partie.'], ['check', 'Le dessin des obstacles suit maintenant exactement leurs bords réels.']] },
  { v: '2.1', date: '2026-12-29', title: 'De vraies sensations',
    feat: [['flag', '26 nouveaux parcours : murs en biais, îlots, longs couloirs, raccourcis risqués.'], ['spark', 'Le scotch orange arrive : il avale presque toute la vitesse de ta balle.'], ['chest', 'Nouvel atout Huile : le temps d’un tir, ta balle ignore scotch, sable, boue, glace et flèches.']],
    play: [['target', 'Roulement refait : départ vif, ralentissement progressif, et la Force compte vraiment.'], ['spark', 'Chaque balle roule sur elle-même, dans le sens de sa course, jusqu’à l’arrêt.'], ['target', 'Visée plus fine : la longueur montre la portée, la largeur montre la précision. Le pourcentage reste sous la balle.'], ['duel', 'Les joueurs virtuels posent leur balle, hésitent parfois, et visent chacun à leur façon.'], ['trio', 'Les meilleurs joueurs virtuels poussent les balles vers l’eau, protègent leurs équipiers et choisissent mieux leurs atouts.'], ['music', 'Le son des frappes suit leur puissance.']],
    fix: [['check', 'Le motif d’une balle ne revient plus à zéro au changement de tour.']] },
  { v: '2.0', date: '2026-12-29', title: 'La ligue prend vie',
    feat: [['mail', 'Messagerie privée entre amis, sur la page Amis et pendant les parties.'], ['news', 'Les nouveautés s’affichent à chaque mise à jour. Leur historique est dans les réglages.']],
    play: [['cup', 'Tournois : les participants sont tirés au sort, du débutant au champion, sans tenir compte de ton classement.'], ['trio', '2v2 et 3v3 : plus ton équipe monte, plus ses adversaires jouent les chocs et l’entraide.'], ['clock', 'Un chronomètre discret suit chaque tour, avec un compte à rebours sur les cinq dernières secondes.'], ['flag', 'Fin de partie : touche l’écran pour revenir au menu. Plus rien ne s’enchaîne sans toi.'], ['podium', 'En tournoi, tu reviens au tableau et tu lances chaque match quand tu veux.']],
    fix: [['check', 'Un tournoi abandonné en cours de route ne donne plus de récompense.']] },
  { v: '1.8', date: '2026-12-29', title: 'Un menu tout neuf',
    more: [['spark', 'Menu principal redessiné : relief, paysage, nuages, balle qui tourne et guirlandes.']],
    play: [['target', 'Tie-break : le nom et la distance de chaque joueur s’affichent avant le résultat.']],
    fix: [['check', 'Tie-break : une balle posée mais jamais jouée ne peut plus gagner.'], ['check', 'Tie-break : une égalité parfaite est toujours rejouée.'], ['check', 'iPhone : le jeu demande maintenant tout l’écran, pour supprimer la bande en bas.']] },
  { v: '1.7', date: '2026-12-29', title: 'Bienvenue à tous',
    feat: [['friends', 'Inscription ouverte : plus besoin de code pour jouer.']], more: [['music', 'Nouvelle musique, plus calme et plus longue.']],
    play: [['target', 'Le tie-break ne se joue qu’à une manche partout.'], ['flag', 'La balle apparaît là où tu touches la zone de départ.']], fix: [['check', 'Inscription sur iPhone : l’écran n’est plus coupé par le clavier.']] },
  { v: '1.6', date: '2026-12-29', title: 'Des fins de partie animées', more: [['friends', '157 portraits à choisir.'], ['spark', 'Les atouts deviennent des cartes à trouver dans les coffres.']], play: [['podium', 'Ton classement s’anime à la fin de chaque partie.'], ['clock', 'Un rappel apparaît quand il reste cinq secondes.']] },
  { v: '1.5', date: '2026-12-29', title: 'Le 3v3 arrive', feat: [['trio', '3v3 classé, avec tes amis ou des joueurs virtuels.'], ['friends', 'Photo de profil.']], more: [['cup', 'Nouveau logo.'], ['chest', 'Une vraie balle dans chaque coffre.']], play: [['duel', 'Chacun a droit au même nombre de tirs avant la fin d’une manche.']] },
  { v: '1.4', date: '2026-12-29', title: 'Le grand classement', feat: [['podium', 'Classement Elo, avec des emblèmes qui évoluent.'], ['friends', 'Observer un ami pendant sa partie.']], more: [['flag', '32 nouveaux parcours.']], play: [['spark', 'La balle roule vraiment, et les rencontres se jouent en deux manches.']] },
  { v: '1.2', date: '2026-12-28', title: 'Force et Précision', feat: [['target', 'Améliore la Force et la Précision de ton joueur.'], ['duel', 'Des adversaires proches de ton classement, trouvés automatiquement.']], play: [['duel', 'Tour par tour, avec de vrais chocs entre les balles.'], ['flag', 'Tu choisis où poser ta balle dans la zone de départ.']] },
  { v: '1.0', date: '2026-12-28', title: 'Premier coup de putter', feat: [['duel', 'Parties à deux, entre amis ou contre des joueurs virtuels.'], ['cup', 'Tournois, missions et défi du jour.']], more: [['sapin', 'Christmas Golf Festival et ses huit parcours enneigés.']] },
];
export const VERSION = NOTES[0].v;
