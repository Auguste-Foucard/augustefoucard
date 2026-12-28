# Les bots

Code : `src/shared/ai.ts` (intelligence), `level()` dans `src/server/league.ts` (niveau choisi), `tourGain()` et `botK()` dans `src/shared/progress.ts` (classement).

## Aucune triche
Un bot passe par le même simulateur, les mêmes tirs et les mêmes règles que les joueurs. Ses caractéristiques sont identiques à celles des humains du match (ou leur moyenne), jamais supérieures. Son temps de réaction est le même à tous les grades (un test le vérifie). Il ne reçoit ni balle plus rapide, ni trou plus large, ni information cachée. Le grade affiché sous son nom est son vrai niveau.

## Ce qui change avec le grade
Tout est interpolé en continu selon son classement (800 à 2150) : chaque point compte, donc il progresse aussi à l'intérieur d'une division.

| Grade | Tirs simulés | Rebonds suivis | Erreur d'angle | Grosses fautes | Tirs par trou mesurés |
|---|---|---|---|---|---|
| Bronze | 20 à 60 | 0 à 2 | 5,7° à 3,2° | 24 à 12 % | 4,7 |
| Argent | 60 à 120 | 2 à 3 | 3,2° à 2,1° | 12 à 6,5 % | 3,2 |
| Or | 120 à 210 | 3 à 6 | 2,1° à 1,3° | 6,5 à 3,5 % | 2,5 |
| Platine | 210 à 340 | 6 à 9 | 1,3° à 0,7° | 3,5 à 1,8 % | 2,1 |
| Diamant | 340 à 520 | 9 à 12 | 0,7° à 0,4° | 1,8 à 0,8 % | 1,9 |
| Master | 520 à 760 | 12 à 16 | 0,4° à 0,2° | 0,8 à 0,2 % | 1,7 |
| Légende | 760 à 1000 | 16 à 20 | 0,2° à 0,1° | moins de 0,2 % | 1,6 |

S'y ajoutent : dès l'Or, la lecture des surfaces, des obstacles mobiles et des tirs « sûrs même si la main tremble » ; dès le Diamant, l'étude du tir suivant depuis chaque point d'arrivée.

## Quel niveau affronte-t-on ?
- **1v1 et 2v2 :** le classement « Parties » du joueur, ou la moyenne de l'équipe. En 2v2, le partenaire bot est au même niveau.
- **Tournoi :** le meilleur des deux classements, bots ou tournoi. Le tableau mélange des adversaires d'environ une division au-dessus ou au-dessous.
- **Au choix :** une ligue précise peut être sélectionnée ; battre plus faible que soi ne rapporte alors presque rien.

## Monter en grade
Les adversaires montent avec le joueur : on se stabilise à son vrai niveau. En tournoi, une sortie précoce coûte des points à partir de l'Argent. Après 300 matchs simulés, un joueur de niveau Bronze reste en Bronze, un joueur de niveau Or finit en Or, et aucun des deux n'a atteint la Légende sur 400 carrières.

## Départage
Avec `target` (centre d'une cible), `think()` ne cherche plus le trou mais l'arrêt au plus près du centre. Écart moyen mesuré : 135 en Bronze, 35 en Or, 3 en Légende (largeur du terrain : 360). Au départage, chacun a un seul tir et les balles ne se touchent pas.

## Tour par tour et chocs
Tous les modes se jouent à tour de rôle, sauf l'entraînement et le défi du jour (contre la montre). Le moins de tirs sur l'ensemble des parcours gagne ; à égalité, départage sur une cible.

- 20 s par tour (8 s après un tour passé). Un tour passé compte un tir. Dix tirs au plus par parcours, et trois de plus que le premier rentré.
- Les balles se percutent, adversaires comme coéquipiers. Une balle poussée dans le trou compte pour son propriétaire, dans l'eau elle revient à sa place.
- Prendre la place : si ta balle s'arrête à moins de 21 unités (une balle et demie) de l'endroit où était la balle que tu as chassée, celle-ci quitte le terrain et rejoue depuis son point de départ précédent, sans tir ajouté.
- Le bot voit les autres balles comme tout le monde. À partir de l'Or, il tient compte de ce que son tir leur fait.

## Les 97 joueurs virtuels
`scripts/rivals.mjs` génère `src/shared/rivals.ts` : pseudo, avatar, niveau, balle et classement fixes. Leurs cinq derniers résultats de départ viennent de matchs réellement joués par le moteur, puis sont remplacés par leurs vraies parties contre les joueurs (table `bm`). Les réglages du jeu précisent que ces adversaires sont virtuels et que le mode classé n'oppose que de vraies personnes.

Une fois son tir décidé, le bot « ajuste » sa visée à l'écran jusqu'au moment de frapper. C'est un simple affichage : le tir est déjà calculé par le serveur.
