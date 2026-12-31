# Les bots

Code : `src/shared/ai.ts` (intelligence), `level()` et `rival()` dans `src/server/league.ts` (choix des adversaires), `settle()` (calcul en fin de rencontre), `src/shared/progress.ts` (formules Elo, paliers d'emblème), `src/client/emblem.ts` (emblèmes).

## Aucune triche
Un bot passe par le même simulateur, les mêmes tirs et les mêmes règles que les joueurs. Il a ses propres améliorations, sa balle et son niveau de balle, dans les mêmes limites qu'un joueur (Force 150 et Précision 130 au plus, bonus de la balle compris). La dispersion est tirée par le serveur au moment du tir, de la même façon pour tous (un test le vérifie). Il ne connaît pas la sienne d'avance.

La Précision est un seuil (`spread`, `fan` dans `src/shared/physics.ts`) : jusqu'à ce pourcentage de force, le tir part exactement où il est visé, au-delà il dévie de plus en plus. Un bot subit la même règle, en plus de sa propre main (`hand` dans `ai.ts`), qui garde une part d'erreur à tout classement.

## Classement
Un seul classement (`LADDER`, une ligne par joueur) pour le 1v1, le 2v2, le 3v3 et chaque match de tournoi. Uniquement des nombres, sans grade. Tout le monde commence à 1 000. Parties privées, « À quatre » entre amis et entraînement ne changent rien. Abandonner compte comme une défaite.

Calcul (`stake`, `eloDelta`) : un Elo entre les moyennes des deux camps, `K × (1 − chances du vainqueur)`. K vaut 60, 120 ou 160 selon le mode à égalité, rejoint 100 quand l'écart grandit, puis 120 pour un exploit. K est identique vu des deux camps : ce que l'un gagne, l'autre le perd, et l'espérance est nulle. Le classement ne monte donc pas tout seul, tant que les bots valent vraiment leurs points (mesures plus bas).

| Adversaires | −400 | −200 | égaux | +200 | +400 | +800 |
|---|---|---|---|---|---|---|
| 1v1, victoire / défaite | +8 / −76 | +16 / −50 | +30 / −30 | +50 / −16 | +76 / −8 | +112 / −1 |
| 2v2, victoire / défaite | +10 / −96 | +26 / −83 | +60 / −60 | +83 / −26 | +96 / −10 | +115 / −1 |
| 3v3, victoire / défaite | +10 / −102 | +31 / −98 | +80 / −80 | +98 / −31 | +102 / −10 | +116 / −1 |

Plafond de force (`FORCE_MAX`, 5.29) : les adversaires virtuels s'arrêtent à 3 000. Au-delà, les points d'un joueur comptent comme 3 000 dans tous les calculs ; sinon une victoire ne rapporterait plus rien et une défaite coûterait 100 points. Simulation depuis 2 300 : un joueur qui vaut 3 000 atteint 10 000 en 400 à 730 parties de 1v1, un joueur qui vaut 3 200 en 150 environ, un joueur qui vaut 2 500 reste autour de 2 500.

Contre les échanges de victoires (`damping`) : entre amis face à face, les points baissent de 40 % à chaque nouvelle rencontre en 24 heures ; entre autres joueurs, à partir de la troisième.

Anciens classements (`bots`, `botduo`, `duel`, `duo`, `trio`, `ffa`, `tour`) : gardés en base sans être lus. La migration part du meilleur 1v1 joué, garde le meilleur record et additionne victoires et défaites. `duos` ne garde que le bilan commun de deux amis.

« Victoire exceptionnelle ! » s'affiche quand l'équipe battue avait au moins six chances sur sept de gagner (`upset`), soit environ 311 points de plus en moyenne. La moyenne est le bon calcul : joué par le moteur (120 rencontres par ligne, ± 9), 1 000 + 2 000 gagne 59 % contre 1 500 + 1 500 et 38 % contre 1 700 + 1 700 ; 1 000 + 1 500 + 2 300 gagne 46 % contre trois joueurs à 1 600.

`peak` est le record de toujours. La saison distribue des récompenses selon l'emblème, sans remise à zéro.

Emblèmes : l'apparence change à 1 000, 1 200, 1 400, 1 600, 1 800, 2 000, 2 300, puis 2 700, 3 200, 4 000, 5 000, 6 500, 8 000 et 10 000 (`TIERS`), avec une pierre brute en dessous de 1 000. Les effets ne tournent que là où l'emblème est mis en avant, jamais pendant une partie, et s'arrêtent si l'appareil demande moins d'animations.

## Des adversaires humains (5.20)
Avant la 5.20, un bot à 2 500 points rentrait 87 % de ses balles à très longue distance, 39 % de ses balles rentrées passaient par trois rebonds ou plus, et son écart médian au tie-break était de 8. C'était injuste : il suivait jusqu'à 20 rebonds de tête.

- **Rebonds préparés (`plannedBounces`)** : aucun sous 1 100, un sous 1 500, deux sous 2 000, parfois trois au-dessus (un tir sur quatre). Au-delà, il devine à peu près où la balle s'arrêtera mais ne compte jamais sur un trou rentré ainsi. Un trou en un après douze rebonds reste possible, par hasard.
- **Sa main (`errs`)** : erreur d'angle et de dosage selon le niveau, la distance, la forme, chaque rebond prévu et les surfaces spéciales de la route. Elle ne descend jamais à zéro (`CURVES`, constante au-dessus de 3 000).
- **Vraie faute** : 28 % à 800, 5 % à 3 000, multipliée par la difficulté du tir. Un tir tout fait est donc presque toujours réussi.
- **Forme du jour (`formOf`)** : main de 20 % plus sûre à 30 % moins sûre, tirée du seul identifiant de la rencontre. Elle ne dépend ni du joueur, ni de sa série, ni de ses résultats.
- **Six caractères (`styleOf`)**, sans lien avec le classement : prudent, agressif, technicien, stratège, audacieux, précis. Ils changent les choix, pas le niveau.
- **Équipe (`block`)** : ne pas s'arrêter sur la route d'un équipier, plutôt sur celle d'un adversaire.
- **Visée** : temps de réflexion variable, parfois 1 à 3 s de plus ; à l'écran, un quart des visées essaient d'abord un autre angle.

Mesures (`node scripts/bots.mjs`, tirs réellement joués ; sous « >350 », part des balles rentrées de très loin avec le trou en vue) :

| Classement | Tirs par trou | Trou en un | De très loin (>350) | Rentrées après ≥ 3 rebonds | ≥ 6 rebonds | Écart médian au tie-break |
|---|---|---|---|---|---|---|
| 900 | 4,50 → 4,61 | 6 % → 5 % | 12 % → 12 % | 2 % → 4 % | 0,5 % → 0,5 % | 80 → 78 |
| 1200 | 3,11 → 3,34 | 12 % → 9 % | 20 % → 22 % | 10 % → 5 % | 1,0 % → 0,6 % | 68 → 66 |
| 1500 | 2,32 → 2,79 | 20 % → 16 % | 37 % → 33 % | 18 % → 7 % | 4,1 % → 2,5 % | 50 → 54 |
| 1800 | 1,99 → 2,73 | 35 % → 17 % | 68 % → 44 % | 25 % → 6 % | 8,3 % → 1,6 % | 33 → 44 |
| 2100 | 1,80 → 2,48 | 45 % → 22 % | 83 % → 50 % | 33 % → 5 % | 13,5 % → 0,5 % | 17 → 27 |
| 2500 | 1,67 → 2,21 | 56 % → 30 % | 87 % → 61 % | 39 % → 5 % | 12,5 % → 0,5 % | 8 → 31 |
| 3000 | 1,63 → 2,46 | 52 % → 37 % | 92 % → 80 % | 44 % → 11 % | 16,9 % → 2,7 % | 5 → 22 |

Repère : dans les replays des vrais joueurs classés entre 1 600 et 1 900, 21 % de trous en un (42 trous seulement, à refaire quand il y en aura davantage).

Victoires du mieux classé : 1 000 contre 1 200, 68 % ; 1 300 contre 1 500, 65 % ; 1 600 contre 1 800, 60 % ; 2 000 contre 2 200, 55 % ; 2 400 contre 2 600, 62 % ; 1 000 contre 1 500, 82 % ; 1 500 contre 2 000, 67 % (70 à 210 parties par ligne). L'écart se tasse au-dessus de 1 600 : c'est voulu, un champion doit rester battable.

## Séries de victoires
Une seule série pour tous les modes classés (`ladders.streak`). Bonus à la victoire : +20 à 2 victoires de suite, +30 à 3, +40 à 4, +50 à 5, +60 à 10, +70 à 15, +80 à 20 (`streakBonus`), sans jamais dépasser 120 points gagnés en une partie (`MAX_GAIN`). Entre joueurs qui se retrouvent sans cesse, le bonus fond comme les points (`damping`). Une défaite remet la série à zéro. Rien, dans les bots ni dans le choix des adversaires, ne lit la série.

## Qui affronte-t-on ?
- **Recherche (`matchmake`) :** de vrais joueurs d'abord, de n'importe quel niveau, puis des adversaires virtuels.
- **1v1 (`spreadElo`) :** 60 % à moins de 100 points, 20 % de 150 à 1 200 points au-dessus, 20 % autant au-dessous. Ceux qu'on vient de rencontrer sont évités.
- **2v2 et 3v3 (`teamDraw`, `mateDraw`) :** chaque joueur virtuel, adversaire ou équipier, a son propre niveau, souvent à plusieurs centaines de points des autres. Des champions s'invitent jusqu'à 3 000. Part des rencontres avec un adversaire à +450 ou plus, et chances théoriques moyennes du joueur : 2v2 à 1000 : 28 %, 47 % ; 3v3 à 1000 : 39 %, 49 % ; 2v2 à 2000 : 47 %, 43 % ; 3v3 à 2000 : 58 %, 45 %.
- **Niveau d'une équipe :** la moyenne des classements.
- **Attente (`WAIT`) :** 6 s en 3v3 ; 2,5 s en 1v1 et 3,5 s en 2v2, seulement si un autre joueur est disponible. Trois victoires en 3v3 donnent un coffre d'équipe (`CREW`).
- **Tournoi :** tirage au sort parmi tous les joueurs virtuels, de 800 à 3 000. Le prix du vainqueur suit le prestige (`tourTier`, `TOUR_PRIZE`).
- **Entraînement :** seul endroit où l'on choisit le niveau.

## Départage
Avec `target` (centre d'une cible), `think()` ne cherche plus le trou mais l'arrêt au plus près du centre. Écart médian : voir le tableau plus haut. Au départage, on joue tour par tour (dix tirs au plus, `TIE_SHOTS`). Dès qu'une balle s'arrête sur la cible, même au bord (`scored`), chacun termine le même tour et la plus proche du centre gagne. Les balles ne se touchent pas et aucune carte ne sert. Les distances ne s'affichent qu'à partir de là, ou après le dixième tir. Un bot contourne les murs comme sur un parcours normal.

## Tour par tour et chocs
Tous les modes se jouent à tour de rôle, sauf l'entraînement seul et le défi du jour. Une rencontre compte trois manches au plus : deux manches classiques sur deux parcours différents, puis un tie-break seulement à égalité. Dès qu'une balle rentre, les autres jouent jusqu'au même nombre de tirs, puis la manche est jugée. **En 2v2 et 3v3, dès que chaque équipe a rentré une balle, la manche s'arrête aussitôt : elle est nulle.** Sinon, on compare les balles rentrées, puis les tirs, puis les distances. Si personne ne rentre en dix tirs, la manche va à la balle la plus proche du trou.

Manche nulle : si le meilleur résultat est partagé, personne ne marque, mais la manche compte. Après deux manches, le joueur en tête gagne ; à égalité (1-1 ou 0-0), tie-break entre les joueurs en tête, en un ou plusieurs tirs, le même nombre pour tous, le plus près du centre. Balles à l'eau au dernier tir : le point de chute le plus proche du centre l'emporte. Égalité parfaite : les manches déjà jouées départagent. Jamais de quatrième terrain.

- Commencer donne parfois un léger avantage sur une manche : à niveau égal, celui qui commence gagne 48 à 59 % des manches décidées jusqu'à 1 900, et 21 à 36 % au-delà, où 8 manches sur 10 sont nulles. Sur la rencontre entière, l'équilibre est tenu : 48 à 54 % à tous les niveaux. `opener()` fait commencer chacun à tour de rôle, d'une partie à l'autre.
- Avant le premier tir, chacun pose sa balle dans la zone de départ (`src/shared/tee.ts`) : une bande, un rectangle ou un carré propre à chaque parcours, parfois deux. Le bot compare plusieurs positions en imaginant quelques tirs depuis chacune.
- 20 s par tour (8 s après un tour passé), et au moins 15 s pour viser après avoir posé sa balle. Un tour passé compte un tir.
- Les balles se percutent, adversaires comme coéquipiers. Une balle poussée dans le trou compte pour son propriétaire, dans l'eau elle revient à sa place (hors mode Mort).
- Mode Mort (actif partout, désactivable en partie privée) : percuter une balle ne l'élimine jamais, elle joue de sa nouvelle position. Une balle adverse poussée dans l'eau ou dans le vide est éliminée : elle repart de la zone de départ, à l'endroit choisi par son joueur, et ses tirs restent comptés. Un équipier, ou mode Mort coupé : la balle revient à sa position précédente.
- Le bot voit les autres balles comme tout le monde. À partir d'environ 1 400, il tient compte de ce que son tir leur fait.
- Jeu d'équipe : quand un équipier a déjà rentré sa balle, rentrer la sienne n'apporte plus rien. À partir de 1 300, le bot protège cette avance (`guard`) : il chasse l'adversaire le plus menaçant, vers l'eau si possible et jamais dans le trou, ou s'arrête sur sa route. Plus haut, il évite aussi de laisser ses équipiers à la merci d'une poussée.

## Les 173 joueurs virtuels
Dont 16 champions de 2 420 à 3 000 points (`--elite`), rencontrés en équipe ou en 1v1 à très haut classement, mais pas en tournoi.

`scripts/rivals.mjs` génère `src/shared/rivals.ts` : pseudo, avatar, niveau, balle et classement fixes. Leurs cinq derniers résultats de départ viennent de matchs réellement joués par le moteur, puis sont remplacés par leurs vraies parties contre les joueurs (table `bm`). Les réglages du jeu précisent que ces adversaires sont virtuels et que le mode classé n'oppose que de vraies personnes.

Une fois son tir décidé, le bot « ajuste » sa visée à l'écran jusqu'au moment de frapper. C'est un simple affichage : le tir est déjà calculé par le serveur.
- **Atouts :** un adversaire virtuel n'a que des cartes qu'un joueur de son niveau peut avoir (`lvl` dans `POWERS`). Il n'en reçoit jamais de spéciale.
- **Prestige :** un adversaire virtuel porte le cadre d'un joueur de son classement (`botPres`). Purement visuel, la pastille de robot reste affichée.
