# Les bots

Code : `src/shared/ai.ts` (intelligence), `level()` dans `src/server/league.ts` (niveau choisi), `tourGain()` et `botK()` dans `src/shared/progress.ts` (classement).

## Aucune triche
Un bot passe par le même simulateur, les mêmes tirs et les mêmes règles que les joueurs. Il a ses propres améliorations, sa balle et son niveau de balle, dans les mêmes limites qu'un joueur (Force 60 à 120, Précision 30 à 100, plus le bonus de la balle). La dispersion est tirée par le serveur au moment du tir, de la même façon pour tous (un test le vérifie). Il ne connaît pas la sienne d'avance.

## Ce qui change avec le grade
Tout est interpolé en continu selon son classement (800 à 2150) : chaque point compte, donc il progresse aussi à l'intérieur d'une division.

| Grade | Force / Précision moyennes | Positions de départ comparées | Tirs par trou mesurés |
|---|---|---|---|
| Bronze | 69 / 41 | 1 | 3,55 |
| Argent | 89 / 57 | 2 | 2,6 |
| Or | 98 / 79 | 3 | 2,15 |
| Platine | | 4 | 1,9 |
| Diamant | 118 / 94 | 5 | 1,75 |
| Master | | 6 | 1,55 |
| Légende | 126 / 111 | 7 à 8 | 1,45 |

Mesures sur les 42 parcours (12 parties par parcours et par grade). Les moyennes de Force et Précision sont prises par cinquième du classement des 157 adversaires. Le nombre de tirs simulés, de rebonds suivis et l'erreur de lecture sont dans `skillOf()` de `ai.ts`.

S'y ajoutent : dès l'Or, la lecture des surfaces, des obstacles mobiles et des tirs « sûrs même si la main tremble » ; dès le Diamant, l'étude du tir suivant depuis chaque point d'arrivée.

## Quel niveau affronte-t-on ?
- **1v1 :** le classement solo du joueur (les couronnes).
- **2v2 entre amis :** le classement du duo (table `duos`), qui part de 1000.
- **Tournoi :** le meilleur des deux classements, solo ou tournoi, à une division près.
- **Cinq premières parties :** adversaires un peu plus faibles.
- **Entraînement :** seul endroit où l'on choisit le grade, sans couronnes ni récompenses.

## Départage
Avec `target` (centre d'une cible), `think()` ne cherche plus le trou mais l'arrêt au plus près du centre. Écart moyen mesuré : 135 en Bronze, 35 en Or, 3 en Légende (largeur du terrain : 360). Au départage, chacun a un seul tir et les balles ne se touchent pas.

## Tour par tour et chocs
Tous les modes se jouent à tour de rôle, sauf l'entraînement seul et le défi du jour. Une rencontre compte deux manches sur deux parcours différents : 2-0, c'est gagné ; à une manche partout, un tie-break sur une cible (un tir chacun, le plus près du centre) donne le 2-1. La première balle dans le trou gagne la manche, sans tour de plus. Si personne ne rentre en dix tirs, la manche va à la balle la plus proche du trou.

- Commencer est un avantage : à niveau égal, celui qui commence gagne 69 % des manches à 1000, 71 % à 1300 et 90 % à 1700 (42 manches simulées par niveau). `opener()` fait donc commencer chacun à tour de rôle, d'une partie à l'autre.
- Avant le premier tir, chacun pose sa balle dans la zone de départ (`src/shared/tee.ts`) : une bande, un rectangle ou un carré propre à chaque parcours, parfois deux. Le bot compare plusieurs positions en imaginant quelques tirs depuis chacune.
- 20 s par tour (8 s après un tour passé), et au moins 15 s pour viser après avoir posé sa balle. Un tour passé compte un tir.
- Les balles se percutent, adversaires comme coéquipiers. Une balle poussée dans le trou compte pour son propriétaire, dans l'eau elle revient à sa place (hors mode Mort).
- Mode Mort (actif partout, désactivable en partie privée) : percuter une balle ne l'élimine jamais, elle joue de sa nouvelle position. Une balle adverse poussée dans l'eau ou dans le vide est éliminée : elle repart de la zone de départ, à l'endroit choisi par son joueur, et ses tirs restent comptés. Un équipier, ou mode Mort coupé : la balle revient à sa position précédente.
- Le bot voit les autres balles comme tout le monde. À partir de l'Or, il tient compte de ce que son tir leur fait.

## Les 157 joueurs virtuels
`scripts/rivals.mjs` génère `src/shared/rivals.ts` : pseudo, avatar, niveau, balle et classement fixes. Leurs cinq derniers résultats de départ viennent de matchs réellement joués par le moteur, puis sont remplacés par leurs vraies parties contre les joueurs (table `bm`). Les réglages du jeu précisent que ces adversaires sont virtuels et que le mode classé n'oppose que de vraies personnes.

Une fois son tir décidé, le bot « ajuste » sa visée à l'écran jusqu'au moment de frapper. C'est un simple affichage : le tir est déjà calculé par le serveur.
