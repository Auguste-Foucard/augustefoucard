# Les bots

Code : `src/shared/ai.ts` (intelligence), `level()` dans `src/server/league.ts` (niveau choisi), `tourGain()` et `botK()` dans `src/shared/progress.ts` (classement).

## Aucune triche
Un bot passe par le même simulateur, les mêmes tirs et les mêmes règles que les joueurs. Ses caractéristiques sont identiques à celles des humains du match (ou leur moyenne), jamais supérieures. Son temps de réaction est le même à tous les grades (un test le vérifie). Il ne reçoit ni balle plus rapide, ni trou plus large, ni information cachée. Le grade affiché sous son nom est son vrai niveau.

## Ce qui change avec le grade
Tout est interpolé en continu selon son classement (800 à 2150) : chaque point compte, donc il progresse aussi à l'intérieur d'une division.

| Grade | Tirs simulés | Rebonds suivis | Erreur d'angle | Grosses fautes | Tirs par trou mesurés |
|---|---|---|---|---|---|
| Bronze | 20 à 60 | 0 à 2 | 5,7° à 3,2° | 24 à 12 % | 7,5 |
| Argent | 60 à 120 | 2 à 3 | 3,2° à 2,1° | 12 à 6,5 % | 4,8 |
| Or | 120 à 210 | 3 à 6 | 2,1° à 1,3° | 6,5 à 3,5 % | 2,8 |
| Platine | 210 à 340 | 6 à 9 | 1,3° à 0,7° | 3,5 à 1,8 % | 2,7 |
| Diamant | 340 à 520 | 9 à 12 | 0,7° à 0,4° | 1,8 à 0,8 % | 2,0 |
| Master | 520 à 760 | 12 à 16 | 0,4° à 0,2° | 0,8 à 0,2 % | 2,0 |
| Légende | 760 à 1000 | 16 à 20 | 0,2° à 0,1° | moins de 0,2 % | 1,8 |

S'y ajoutent : dès l'Or, la lecture des surfaces, des obstacles mobiles et des tirs « sûrs même si la main tremble » ; dès le Diamant, l'étude du tir suivant depuis chaque point d'arrivée.

## Quel niveau affronte-t-on ?
- **1v1 et 2v2 :** le classement « Contre les bots » du joueur, ou la moyenne de l'équipe. En 2v2, le partenaire bot est au même niveau.
- **Tournoi :** le meilleur des deux classements, bots ou tournoi. Le tableau mélange des adversaires d'environ une division au-dessus ou au-dessous.
- **Au choix :** une ligue précise peut être sélectionnée ; battre plus faible que soi ne rapporte alors presque rien.

## Monter en grade
Les adversaires montent avec le joueur : on se stabilise à son vrai niveau. En tournoi, une sortie précoce coûte des points à partir de l'Argent. Après 300 matchs simulés, un joueur de niveau Bronze reste en Bronze, un joueur de niveau Or finit en Or, et aucun des deux n'a atteint la Légende sur 400 carrières.

## Départage
Avec `target` (centre d'une cible), `think()` ne cherche plus le trou mais l'arrêt au plus près du centre. Écart moyen mesuré : 135 en Bronze, 35 en Or, 3 en Légende (largeur du terrain : 360). Le mode départage lui-même n'existe pas encore dans le jeu.
