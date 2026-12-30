# Les bots

Code : `src/shared/ai.ts` (intelligence), `level()` et `rival()` dans `src/server/league.ts` (choix des adversaires), `rateBots()` et `rank()` (calcul en fin de rencontre), `src/shared/progress.ts` (formules Elo, paliers d'emblème), `src/client/emblem.ts` (emblèmes).

## Aucune triche
Un bot passe par le même simulateur, les mêmes tirs et les mêmes règles que les joueurs. Il a ses propres améliorations, sa balle et son niveau de balle, dans les mêmes limites qu'un joueur (Force 150 et Précision 130 au plus, bonus de la balle compris). La dispersion est tirée par le serveur au moment du tir, de la même façon pour tous (un test le vérifie). Il ne connaît pas la sienne d'avance.

La Précision est un seuil (`spread`, `fan` dans `src/shared/physics.ts`) : jusqu'à ce pourcentage de force, le tir part exactement où il est visé, au-delà il dévie de plus en plus. Un bot subit la même règle, en plus de sa propre main (`hand` dans `ai.ts`), qui garde une part d'erreur à tout classement.

## Classement
Uniquement des nombres, sans grade. Tout le monde commence à 1 000. Le calcul est un Elo : `K × (résultat − chances de gagner)`, avec K = 64 les 30 premières rencontres, 56 jusqu'à 100, puis 48. Il a lieu une seule fois, à la fin de la rencontre complète. Abandonner compte comme une défaite.

Avec K = 64 : battre un joueur à −200 / égal / +200 / +300 rapporte 15 / 32 / 49 / 54 ; perdre contre un joueur à −200 / égal / +200 coûte 49 / 32 / 15.

**En équipe (`botduo`, `duo`, `trio`)** l'enjeu est plus fort et constant (`TEAM_K`) : 120 en 2v2, 150 en 3v3, avec la même formule Elo entre les moyennes des deux équipes. Gains et pertes se répondent, rien n'est offert :

| Équipe adverse | −400 | −200 | égale | +200 | +400 | +800 |
|---|---|---|---|---|---|---|
| 2v2, victoire / défaite | +11 / −109 | +29 / −91 | +60 / −60 | +91 / −29 | +109 / −11 | +119 / −1 |
| 3v3, victoire / défaite | +14 / −136 | +36 / −114 | +75 / −75 | +114 / −36 | +136 / −14 | +149 / −1 |

« Victoire exceptionnelle ! » s'affiche quand l'équipe battue avait au moins six chances sur sept de gagner (`upset`), soit environ 311 points de plus en moyenne. La moyenne est le bon calcul : joué par le moteur (120 rencontres par ligne, ± 9), 1 000 + 2 000 gagne 59 % contre 1 500 + 1 500 et 38 % contre 1 700 + 1 700 ; 1 000 + 1 500 + 2 300 gagne 46 % contre trois joueurs à 1 600.

| Classement | Adversaires | Mis à jour par |
|---|---|---|
| `bots` | 1v1, joueurs virtuels | Jouer |
| `botduo` | 2v2, joueurs virtuels (par joueur, moyenne d'équipe) | 2v2 avec un ami |
| `trio` | 3v3 : vrais joueurs ou joueurs virtuels, un seul classement par joueur | 3v3 classé |
| `duel`, `duo`, `ffa` | vrais joueurs uniquement | Vrais joueurs |
| `tour` | tournois | chaque match de tournoi |

Les tables `duos` et `pairs` gardent en plus le classement de chaque équipe. Parties privées et entraînement ne changent rien. `peak` est le record de toujours. La saison distribue des récompenses selon l'emblème, sans remise à zéro.

Emblèmes : l'apparence change à 1 000, 1 200, 1 400, 1 600, 1 800, 2 000 et 2 300 (`TIERS`), avec une pierre brute en dessous de 1 000. Les effets ne tournent que là où l'emblème est mis en avant, jamais pendant une partie, et s'arrêtent si l'appareil demande moins d'animations.

## Ce qui change avec le classement
Tout est interpolé en continu (800 à 3 000) : chaque point compte. Le classement fixe la précision totale : un bot mieux équipé doit moins à sa main, et le style (prudent, rapide…) ne fait que nuancer.

**Aucun bot n'est parfait.** À chaque tir, il peut commettre une vraie faute : angle mal lu ou force mal dosée (`blunder`). La probabilité baisse avec le classement, de 30 % à 800 jusqu'à 3,5 % à 3 000, sans jamais atteindre zéro (un test le vérifie).

| Classement | Force / Précision moyennes | Niveau moyen | Tirs par trou mesurés |
|---|---|---|---|
| 900 | 66 / 36 | 5 | 3,56 |
| 1 100 | 77 / 49 | 10 | 2,61 |
| 1 300 | 91 / 58 | 18 | 2,08 |
| 1 500 | 94 / 71 | 25 | 1,72 |
| 1 700 | 100 / 84 | 32 | 1,61 |
| 1 900 | 117 / 89 | 40 | 1,38 |
| 2 150 | 122 / 106 | 49 | 1,30 |
| 2 350 | 132 / 114 | 59 | 1,31 |

Mesures de la version 2.4 (`node scripts/mesures.mjs`, environ 17 minutes, 1 360 trous et 400 rencontres par ligne) : à refaire après tout changement de physique, de visée ou de tactique.

Victoires du bot classé 200 points plus haut (l'Elo théorique prévoit 74 à 77 %) :

| Écart | 900 / 1 100 | 1 100 / 1 300 | 1 300 / 1 500 | 1 500 / 1 700 | 1 700 / 1 900 | 1 900 / 2 100 | 2 150 / 2 350 |
|---|---|---|---|---|---|---|---|
| Victoires (± 5) | 72 % | 76 % | 71 % | 56 % | 75 % | 64 % | 69 % |

Points faibles connus : 1 500 et 1 700 sont presque du même niveau, et l'écart se tasse au-dessus de 1 900, où la plupart des trous se font en un coup (76 % à 2 150).

## Qui affronte-t-on ?
- **1v1 :** un adversaire virtuel est choisi autour du classement du joueur, avec un écart tiré au sort (`spreadElo`) : 60 % à moins de 80 points, 28 % entre 80 et 160, 12 % entre 160 et 260, autant vers le haut que vers le bas. Ceux qu'on vient de rencontrer sont évités.
- **2v2 et 3v3 (`teamDraw`) :** chaque adversaire a son propre niveau, tiré autour de la moyenne de l'équipe, souvent à plusieurs centaines de points de ses partenaires. Parfois un champion s'invite, de +450 points jusqu'à 3 000 : environ une partie sur huit à 1 000 points et 29 % à 2 000 en 2v2, 19 % et 39 % en 3v3, où ils sont parfois deux. En moyenne, l'équipe du joueur garde 44 à 47 % de chances théoriques. Les équipiers virtuels varient aussi (`mateDraw`), surtout en 3v3.
- **2v2 :** le niveau de départ est la moyenne des classements 2v2 des deux amis.
- **3v3 :** la moyenne des classements 3v3 de l'équipe. Une autre équipe de vrais joueurs est cherchée pendant 6 s (`TRIO_WAIT`), puis des joueurs virtuels complètent. Trois victoires donnent un coffre d'équipe (`CREW`).
- **Tournoi :** le meilleur des deux classements, habituel ou tournoi.
- **Vrais joueurs :** les plus proches de la file, avec une tolérance qui s'élargit avec l'attente.
- **Entraînement :** seul endroit où l'on choisit le niveau.

## Départage
Avec `target` (centre d'une cible), `think()` ne cherche plus le trou mais l'arrêt au plus près du centre. Écart moyen mesuré : 105 à 900, 53 à 1 300, 30 à 1 700, 4 à 2 350 (largeur du terrain : 360). Au départage, chacun a un seul tir et les balles ne se touchent pas.

## Tour par tour et chocs
Tous les modes se jouent à tour de rôle, sauf l'entraînement seul et le défi du jour. Une rencontre compte trois manches au plus : deux manches classiques sur deux parcours différents, puis un tie-break seulement à égalité. Dès qu'une balle rentre, les autres jouent jusqu'au même nombre de tirs, puis la manche est jugée. **En 2v2 et 3v3, dès que chaque équipe a rentré une balle, la manche s'arrête aussitôt : elle est nulle.** Sinon, on compare les balles rentrées, puis les tirs, puis les distances. Si personne ne rentre en dix tirs, la manche va à la balle la plus proche du trou.

Manche nulle : si le meilleur résultat est partagé, personne ne marque, mais la manche compte. Après deux manches, le joueur en tête gagne ; à égalité (1-1 ou 0-0), tie-break entre les joueurs en tête, un tir chacun, le plus près du centre. Balles à l'eau : le point de chute le plus proche du centre l'emporte. Égalité parfaite : les manches déjà jouées départagent. Jamais de quatrième terrain.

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
