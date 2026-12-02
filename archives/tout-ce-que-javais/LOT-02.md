# Lot 02 — la démonstration jouable

Ce lot rend la démonstration entièrement illustrée. Une scène à la fois, toujours dans le même ordre :

1. **L’image maîtresse** : la scène complète (décor + personnages), générée en une fois. C’est la seule image où ChatGPT invente quelque chose ; tout le reste en découle, ce qui garantit que les personnages restent les mêmes et à la même place.
2. **La plaque** : la même image, personnages retirés (retouche avec sélection).
3. **Les calques** : les personnages détourés DANS l’image maîtresse (Photopea → Sélection › Sujet, ou remove.bg), exportés en PNG transparent plein cadre.
4. **Les variantes** : retouches de l’image maîtresse avec sélection du visage seulement (les mains si indiqué). Livrées telles quelles, opaques : le jeu découpe le visage.
5. **Agrandir** ×2 (Upscayl) les images opaques avant de détourer ; ×4 pour les personnages marqués « zoomable ».

Joindre à CHAQUE demande : **r00.lui** et/ou **r00.elle** (visages), **r00.mains** pour les mains. Ne pas joindre r00.expressions-* comme référence de visage (autre style).

Nommer chaque fichier par son identifiant (`s12.elle~sourire.png`), le déposer dans l’atelier, vérifier le cadrage et placer les repères.

## s12 — La tour Eiffel scintille

*Elle regarde la tour scintiller. Lui la photographie. Au chapitre 7, il revient seul : même cadrage ; pour la première fois, il photographie Paris.*

### 1. Image maîtresse s12 — à garder, elle n’entre pas dans le jeu

```text
STYLE — Illustration 2D peinte à la main pour un roman graphique interactif adulte et mélancolique. Gouache et aquarelle sur papier à grain visible, contours délicats au crayon de couleur brun-violet, légèrement irréguliers, jamais noirs. Couleurs pastel désaturées (lavande, rose poudré, bleu ardoise, crème, brun chaud) et illuminations dorées. Lumière de cinéma douce, ombres colorées (violet, bleu), halos chauds autour des lampes. Bords de lavis, pigments qui granulent, petites imperfections. Personnages légèrement stylisés, humains, adultes, très expressifs par le regard et les mains ; ni photoréaliste, ni 3D, ni anime brillant, ni vectoriel lisse. Aucun texte, aucun logo, aucune marque.

LUI : homme de 28 ans, silhouette fine, épaules étroites. Cheveux châtain cuivré (reflets roux à la lumière), ondulés, en bataille, plus volumineux sur le dessus, quelques mèches sur le front. Moustache légère, barbe de trois jours très fine. Yeux bruns doux, sourcils droits, teint clair légèrement rosé, quelques taches de rousseur sur le nez. Pull demi-zip en polaire bleu nuit au col montant, pantalon sombre, bandoulière en cuir brun en travers du torse, appareil photo hybride noir. Une bague argentée à l’annulaire droit. Regard d’admirateur : quand elle est là, il la regarde, elle.

ELLE : femme de 35 ans d’origine maghrébine, quelques années de plus que lui (cela se voit avec douceur : pommettes plus dessinées, légers plis rieurs au coin des yeux, posture assurée). Longs cheveux brun très foncé, PARFAITEMENT LISSES (aucune ondulation, aucune boucle, aucun chignon), détachés, jusqu’au milieu du dos, raie sur le côté gauche. Sourcils dessinés, grands yeux en amande brun très foncé, regard profond, longs cils, petit grain de beauté sous l’œil gauche. Teint olive chaud, lèvres pleines rose brun. Créoles dorées, fines bagues dorées (majeur et annulaire). Manteau long brun chocolat, gros pull crème en maille torsadée, grande écharpe crème en grosse maille. Charismatique, drôle, indépendante, jamais froide.

IMAGE MAÎTRESSE de la scène « La tour Eiffel scintille ».

Décor et cadrage : Plan large depuis le quai : la tour Eiffel dorée à gauche du centre (sommet vers x 1170, y 120 ; base cachée derrière la rive, y 1250), la Seine avec ses reflets, la rive d’en face, garde-corps en fer forgé, réverbère et arbre à guirlandes à droite, chalets d’un marché de Noël au loin à droite, pavés du quai au premier plan. Quai de Seine la nuit avant Noël, la tour Eiffel illuminée en or sur l’autre rive à gauche, reflets dorés dans l’eau, garde-corps en fer forgé, réverbère et arbre nu à guirlandes à droite, chalets lumineux d’un petit marché de Noël au loin, pavés du quai.

Personnage à sa place (de 0 à 44 % de la largeur, de 24 à 100 % de la hauteur) : Lui, de dos et de trois-quarts au premier plan gauche, coupé à la taille, appareil levé vers la droite, écran arrière de l’appareil NOIR UNI, éclairé par la lumière dorée de la tour. Expression : Il ne vise pas la tour : il vise vers la droite, vers elle.

Personnage à sa place (de 62 à 89 % de la largeur, de 36 à 100 % de la hauteur) : Elle, au milieu droit, de la tête à la taille, de trois-quarts tournée vers la tour à gauche, la tête un peu levée, émerveillée, lumière dorée sur la joue, cheveux longs sur le manteau. Expression : Elle regarde la tour, la tête un peu levée, émerveillée ; la lumière dorée sur sa joue.

Format paysage 1536 × 1024. Images jointes : r00.lui, r00.elle, s12.photo-noel.concept (émotion seulement). Mêmes visages et même technique peinte que r00.lui et r00.elle ; suivre les planches pour les visages et les proportions, mais ses cheveux à elle restent parfaitement lisses même si une planche les montre ondulés. Aucun texte.
```

### 2. `s12.plaque`

Retoucher l’image maîtresse : sélectionner tous les personnages, consigne « retire les personnages et reconstitue le décor derrière eux, ne change rien d’autre ».

- Repères à placer dans l’atelier : tour.
- Dans le jeu : Scintillement de la tour toutes les 15 s pendant 5 s (généré sur la zone « tour »), reflets dans la Seine qui ondulent, guirlandes, passants.

### 3. `s12.elle`

Détourer ce personnage dans l’image maîtresse (agrandie). PNG transparent plein cadre.

- Expression : Elle regarde la tour, la tête un peu levée, émerveillée ; la lumière dorée sur sa joue.
- Zoomable (vue dans le viseur) : agrandir ×4.
- Repères à placer dans l’atelier : visage.
- Dans le jeu : Respiration (le buste se soulève de 0,6 %, pivot à la taille, cycle 3,5 à 4,5 s), micro-balancement de la tête (±0,5°), clignement des yeux toutes les 3 à 6 s (variante « cligne »). Lumière du scintillement sur son visage (générée). Ch. 7 : réapparaît en souvenir sépia.

### 4. `s12.lui`

Détourer ce personnage dans l’image maîtresse (agrandie). PNG transparent plein cadre.

- Expression : Il ne vise pas la tour : il vise vers la droite, vers elle.
- Repères à placer dans l’atelier : ecran, tete.
- Dans le jeu : Respiration ; disparaît dans le viseur.

### 5. `s12.elle~tourne`

Retoucher l’image d’où vient `s12.elle` (l’image maîtresse) en sélectionnant le visage seulement : « garde tout identique ; change seulement l’expression : elle se tourne vers lui (vers la gauche), amusée. ». Livrer l’image entière, opaque.

- Expression : Après la photo : elle se tourne vers lui, amusée : « Tu ne regardes jamais la tour. »
- Dans le jeu : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.

### 6. `s12.elle~sourire`

Retoucher l’image d’où vient `s12.elle` (l’image maîtresse) en sélectionnant le visage seulement : « garde tout identique ; change seulement l’expression : elle sourit, touchée, les yeux brillants. ». Livrer l’image entière, opaque.

- Expression : « Je sais. » : elle sourit, touchée, les yeux qui brillent.
- Dans le jeu : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.

### 7. `s12.elle~cligne`

Retoucher l’image d’où vient `s12.elle` (l’image maîtresse) en sélectionnant le visage seulement : « garde tout identique ; change seulement l’expression : paupières fermées. ». Livrer l’image entière, opaque.

- Expression : Paupières closes.
- Dans le jeu : 120 ms toutes les 3 à 6 s.

### 8. `s12.plaque-froide`

Retoucher `s12.plaque` (sans sélection, ou en sélectionnant le ciel et les lumières) : « garde exactement le même cadrage ; Le même quai, même cadrage exact, une autre nuit : pluie fine, lumière froide bleu-gris, marché de Noël fermé, quelques couples sous des parapluies. La tour brille toujours. »

- Repères à placer dans l’atelier : tour.

### 9. `s12.lui-seul`

Retoucher l’image maîtresse en sélectionnant ce personnage : « Même homme, même place, sous la pluie fine, de dos, l’appareil levé vers la tour. » — puis détourer. PNG transparent plein cadre.

- Expression : Même pose, mais sous la pluie, épaules mouillées ; il vise la tour.
- Repères à placer dans l’atelier : ecran, tete.

## s01 — Rue de Montmartre — la rencontre

*Il photographie la basilique. Elle entre dans le cadre. Il ne photographiera plus jamais la basilique.*

### 10. Image maîtresse s01 — à garder, elle n’entre pas dans le jeu

```text
STYLE — Illustration 2D peinte à la main pour un roman graphique interactif adulte et mélancolique. Gouache et aquarelle sur papier à grain visible, contours délicats au crayon de couleur brun-violet, légèrement irréguliers, jamais noirs. Couleurs pastel désaturées (lavande, rose poudré, bleu ardoise, crème, brun chaud) et illuminations dorées. Lumière de cinéma douce, ombres colorées (violet, bleu), halos chauds autour des lampes. Bords de lavis, pigments qui granulent, petites imperfections. Personnages légèrement stylisés, humains, adultes, très expressifs par le regard et les mains ; ni photoréaliste, ni 3D, ni anime brillant, ni vectoriel lisse. Aucun texte, aucun logo, aucune marque.

LUI : homme de 28 ans, silhouette fine, épaules étroites. Cheveux châtain cuivré (reflets roux à la lumière), ondulés, en bataille, plus volumineux sur le dessus, quelques mèches sur le front. Moustache légère, barbe de trois jours très fine. Yeux bruns doux, sourcils droits, teint clair légèrement rosé, quelques taches de rousseur sur le nez. Pull demi-zip en polaire bleu nuit au col montant, pantalon sombre, bandoulière en cuir brun en travers du torse, appareil photo hybride noir. Une bague argentée à l’annulaire droit. Regard d’admirateur : quand elle est là, il la regarde, elle.

ELLE : femme de 35 ans d’origine maghrébine, quelques années de plus que lui (cela se voit avec douceur : pommettes plus dessinées, légers plis rieurs au coin des yeux, posture assurée). Longs cheveux brun très foncé, PARFAITEMENT LISSES (aucune ondulation, aucune boucle, aucun chignon), détachés, jusqu’au milieu du dos, raie sur le côté gauche. Sourcils dessinés, grands yeux en amande brun très foncé, regard profond, longs cils, petit grain de beauté sous l’œil gauche. Teint olive chaud, lèvres pleines rose brun. Créoles dorées, fines bagues dorées (majeur et annulaire). Manteau long brun chocolat, gros pull crème en maille torsadée, grande écharpe crème en grosse maille. Charismatique, drôle, indépendante, jamais froide.

IMAGE MAÎTRESSE de la scène « Rue de Montmartre — la rencontre ».

Décor et cadrage : Plan large, objectif moyen, caméra à hauteur d’homme. La rue pavée monte vers le fond ; le Sacré-Cœur, éclairé, au centre haut (vers x 1700, y 250–750). À droite, un petit café à store bordeaux festonné, vitrine dorée, ardoise, tables rondes et bougies ; jardinière de petits sapins à lumières au premier plan droit. Guirlandes d’ampoules en travers de la rue, réverbères parisiens, arbres nus avec quelques feuilles dorées, pavés mouillés qui reflètent les lumières. Rue pavée de Montmartre qui monte vers le Sacré-Cœur éclairé, à l’heure bleue, quelques jours avant Noël. À droite un petit café au store bordeaux festonné, vitrine dorée, tables rondes et bougies, une jardinière de petits sapins lumineux au premier plan. Guirlandes d’ampoules dorées en travers de la rue, réverbères, pavés mouillés qui reflètent les lumières, quelques passants lointains, neige très légère.

Personnage à sa place (de 0 à 44 % de la largeur, de 24 à 100 % de la hauteur) : Lui, de dos et de trois-quarts au premier plan gauche, coupé à la taille, l’appareil photo levé à hauteur des yeux ; l’écran arrière de l’appareil est visible, ÉCRAN NOIR UNI (le jeu y affiche la visée en direct). Expression : On ne voit pas son visage : la nuque, une oreille, une pointe de moustache. Posture concentrée, un peu penchée vers l’avant.

Personnage à sa place (de 74 à 94 % de la largeur, de 47 à 100 % de la hauteur) : La même femme, arrêtée au même endroit, de trois-quarts, le visage levé vers les guirlandes dorées au-dessus de la rue, émerveillée, un sourire à peine. Expression : Arrêtée, le visage levé vers les guirlandes, émerveillée, un sourire à peine.

Format paysage 1536 × 1024. Images jointes : r00.lui, r00.elle, s01.montmartre-photo.concept (émotion seulement). Mêmes visages et même technique peinte que r00.lui et r00.elle ; suivre les planches pour les visages et les proportions, mais ses cheveux à elle restent parfaitement lisses même si une planche les montre ondulés. Aucun texte.
```

### 11. `s01.plaque`

Retoucher l’image maîtresse : sélectionner tous les personnages, consigne « retire les personnages et reconstitue le décor derrière eux, ne change rien d’autre ».

- Dans le jeu : Neige (générée), scintillement des guirlandes et respiration des réverbères (carte de lumière extraite automatiquement des zones claires), reflets qui frémissent, flou de profondeur dans le viseur (généré).

### 12. `s01.lui`

Détourer ce personnage dans l’image maîtresse (agrandie). PNG transparent plein cadre.

- Expression : On ne voit pas son visage : la nuque, une oreille, une pointe de moustache. Posture concentrée, un peu penchée vers l’avant.
- Repères à placer dans l’atelier : ecran, tete.
- Dans le jeu : Respiration ; il disparaît en fondu quand on passe dans le viseur ; l’écran de l’appareil affiche ce qu’il vise.

### 13. `s01.elle.marche`

Retoucher l’image maîtresse en sélectionnant ce personnage : « La femme de trois-quarts, en marche vers la gauche, le long du café, de la tête à la taille, regard sur la rue devant elle, écharpe qui flotte. » — puis détourer. PNG transparent plein cadre.

- Expression : Elle marche sans le voir, le regard sur la rue, l’écharpe qui flotte un peu, les mains dans les poches de son manteau.
- Zoomable (vue dans le viseur) : agrandir ×4.
- Repères à placer dans l’atelier : visage.
- Dans le jeu : Elle entre par la droite et glisse vers sa place (translation + petit rebond de pas, 1,7 pas/s) ; bruit de talons sur les pavés.

### 14. `s01.elle.arret`

Détourer ce personnage dans l’image maîtresse (agrandie). PNG transparent plein cadre.

- Expression : Arrêtée, le visage levé vers les guirlandes, émerveillée, un sourire à peine.
- Zoomable (vue dans le viseur) : agrandir ×4.
- Repères à placer dans l’atelier : visage.
- Dans le jeu : Respiration (le buste se soulève de 0,6 %, pivot à la taille, cycle 3,5 à 4,5 s), micro-balancement de la tête (±0,5°), clignement des yeux toutes les 3 à 6 s (variante « cligne »). Elle est zoomable : vue à travers l’appareil, net/flou selon la mise au point.

### 15. `s01.elle.arret~tourne`

Retoucher l’image d’où vient `s01.elle.arret` (l’image maîtresse) en sélectionnant le visage seulement : « garde tout identique ; change seulement l’expression : elle tourne les yeux vers nous (l’objectif), surprise douce, sourcils un peu levés. ». Livrer l’image entière, opaque.

- Expression : Elle tourne les yeux vers l’objectif (vers lui) : surprise douce, sourcils légèrement levés, lèvres entrouvertes.
- Dans le jeu : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.

### 16. `s01.elle.arret~sourire`

Retoucher l’image d’où vient `s01.elle.arret` (l’image maîtresse) en sélectionnant le visage seulement : « garde tout identique ; change seulement l’expression : elle sourit franchement vers nous, yeux plissés par le rire. ». Livrer l’image entière, opaque.

- Expression : Elle sourit franchement à l’objectif, yeux plissés de rire, une joie qui la surprend elle-même.
- Dans le jeu : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.

### 17. `s01.elle.arret~cligne`

Retoucher l’image d’où vient `s01.elle.arret` (l’image maîtresse) en sélectionnant le visage seulement : « garde tout identique ; change seulement l’expression : mêmes traits, paupières fermées. ». Livrer l’image entière, opaque.

- Expression : Paupières closes (clignement).
- Dans le jeu : Affichée 120 ms toutes les 3 à 6 s.

### 18. `s01.avant`

Détourer cet élément du décor dans l’image maîtresse (agrandie). PNG transparent plein cadre.

- Dans le jeu : Petites ampoules qui scintillent (générées). Elle passe DERRIÈRE ce calque (il cache ses jambes).

### 19. `s01.elle.proche`

Retoucher l’image maîtresse en sélectionnant ce personnage : « La même femme, plus proche, de la tête à la poitrine, tournée vers l’homme à gauche, curieuse et amusée, un sourcil levé, tête penchée. » — puis détourer. PNG transparent plein cadre.

- Expression : Curieuse et amusée, un sourcil levé, la tête légèrement penchée : « Tu me montres ? »
- Repères à placer dans l’atelier : visage.
- Dans le jeu : Respiration (le buste se soulève de 0,6 %, pivot à la taille, cycle 3,5 à 4,5 s), micro-balancement de la tête (±0,5°), clignement des yeux toutes les 3 à 6 s (variante « cligne »). Arrive en fondu + léger zoom depuis s01.elle.arret.

### 20. `s01.elle.proche~regarde`

Retoucher l’image d’où vient `s01.elle.proche` (l’image maîtresse) en sélectionnant le visage seulement : « garde tout identique ; change seulement l’expression : elle baisse les yeux vers l’écran de l’appareil, attentive. ». Livrer l’image entière, opaque.

- Expression : Elle baisse les yeux vers l’écran de l’appareil, attentive.
- Dans le jeu : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.

### 21. `s01.elle.proche~rit`

Retoucher l’image d’où vient `s01.elle.proche` (l’image maîtresse) en sélectionnant le visage seulement : « garde tout identique ; Change le visage et la main droite : elle rit, la main à moitié devant la bouche. ». Livrer l’image entière, opaque.

- Expression : Elle rit, une main à moitié devant la bouche (inclure la main dans la sélection) : « Tu as raté le Sacré-Cœur. »
- Dans le jeu : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.

### 22. `s01.elle.proche~tendre`

Retoucher l’image d’où vient `s01.elle.proche` (l’image maîtresse) en sélectionnant le visage seulement : « garde tout identique ; change seulement l’expression : elle le regarde, touchée, silencieuse, sourire très doux. ». Livrer l’image entière, opaque.

- Expression : Après « Non. » : elle le regarde, touchée, silencieuse, un sourire très doux.
- Dans le jeu : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.

### 23. `s01.elle.proche~cligne`

Retoucher l’image d’où vient `s01.elle.proche` (l’image maîtresse) en sélectionnant le visage seulement : « garde tout identique ; change seulement l’expression : paupières fermées. ». Livrer l’image entière, opaque.

- Expression : Paupières closes (clignement).
- Dans le jeu : 120 ms toutes les 3 à 6 s.

### 24. `s01.lui-montre`

Retoucher l’image maîtresse en sélectionnant ce personnage : « Même personnage, même place : il baisse l’appareil photo à hauteur de poitrine et tourne l’écran vers la femme à droite (écran noir uni). » — puis détourer. PNG transparent plein cadre.

- Expression : Il a baissé l’appareil et le tend un peu vers la droite, vers elle ; on devine un sourire timide sur sa joue.
- Repères à placer dans l’atelier : ecran, tete.
- Dans le jeu : Fondu enchaîné depuis s01.lui quand le joueur touche l’appareil.

## s03 — La balustrade — les mains

*Le geste qui deviendra le cœur du jeu : rapprocher. Au chapitre 6, il faudra séparer.*

### 25. Image maîtresse s03 — à garder, elle n’entre pas dans le jeu

```text
STYLE — Illustration 2D peinte à la main pour un roman graphique interactif adulte et mélancolique. Gouache et aquarelle sur papier à grain visible, contours délicats au crayon de couleur brun-violet, légèrement irréguliers, jamais noirs. Couleurs pastel désaturées (lavande, rose poudré, bleu ardoise, crème, brun chaud) et illuminations dorées. Lumière de cinéma douce, ombres colorées (violet, bleu), halos chauds autour des lampes. Bords de lavis, pigments qui granulent, petites imperfections. Personnages légèrement stylisés, humains, adultes, très expressifs par le regard et les mains ; ni photoréaliste, ni 3D, ni anime brillant, ni vectoriel lisse. Aucun texte, aucun logo, aucune marque.

LUI : homme de 28 ans, silhouette fine, épaules étroites. Cheveux châtain cuivré (reflets roux à la lumière), ondulés, en bataille, plus volumineux sur le dessus, quelques mèches sur le front. Moustache légère, barbe de trois jours très fine. Yeux bruns doux, sourcils droits, teint clair légèrement rosé, quelques taches de rousseur sur le nez. Pull demi-zip en polaire bleu nuit au col montant, pantalon sombre, bandoulière en cuir brun en travers du torse, appareil photo hybride noir. Une bague argentée à l’annulaire droit. Regard d’admirateur : quand elle est là, il la regarde, elle.

ELLE : femme de 35 ans d’origine maghrébine, quelques années de plus que lui (cela se voit avec douceur : pommettes plus dessinées, légers plis rieurs au coin des yeux, posture assurée). Longs cheveux brun très foncé, PARFAITEMENT LISSES (aucune ondulation, aucune boucle, aucun chignon), détachés, jusqu’au milieu du dos, raie sur le côté gauche. Sourcils dessinés, grands yeux en amande brun très foncé, regard profond, longs cils, petit grain de beauté sous l’œil gauche. Teint olive chaud, lèvres pleines rose brun. Créoles dorées, fines bagues dorées (majeur et annulaire). Manteau long brun chocolat, gros pull crème en maille torsadée, grande écharpe crème en grosse maille. Charismatique, drôle, indépendante, jamais froide.

IMAGE MAÎTRESSE de la scène « La balustrade — les mains ».

Décor et cadrage : Gros plan horizontal sur le dessus d’une balustrade de pierre (bande y 1180 → 1450), légère neige sur l’arête ; au-delà, Paris de nuit en contrebas, toits et mille fenêtres, très flou (bokeh), la tour Eiffel minuscule et dorée à droite. Le tiers inférieur : la face de la pierre, dans l’ombre. Gros plan sur le dessus d’une balustrade en pierre enneigée en haut de Montmartre, la nuit ; au-delà, Paris en contrebas très flou, bokeh de fenêtres dorées, petite tour Eiffel lumineuse au loin.

Personnage à sa place (de 0 à 47 % de la largeur, de 49 à 76 % de la hauteur) : Gros plan : la main droite de l’homme posée à plat sur la pierre, venant du bord gauche (manche de pull bleu nuit), doigts vers la droite, détendus et hésitants, bague argentée. Expression : Doigts détendus, légèrement écartés, hésitants ; la bague argentée visible.

Personnage à sa place (de 58 à 100 % de la largeur, de 49 à 77 % de la hauteur) : Gros plan : la main gauche de la femme posée à plat sur la pierre, venant du bord droit (manche de pull crème en grosse maille), doigts vers la gauche, calmes, bagues dorées. Expression : Doigts fins, calmes ; bagues dorées.

Format paysage 1536 × 1024. Images jointes : r00.lui, r00.elle, r00.mains. Mêmes visages et même technique peinte que r00.lui et r00.elle ; suivre les planches pour les visages et les proportions, mais ses cheveux à elle restent parfaitement lisses même si une planche les montre ondulés. Aucun texte.
```

### 26. `s03.plaque`

Retoucher l’image maîtresse : sélectionner tous les personnages, consigne « retire les personnages et reconstitue le décor derrière eux, ne change rien d’autre ».

- Dans le jeu : Bokeh qui respire (généré), neige rare.

### 27. `s03.plaque-froide`

Retoucher `s03.plaque` (sans sélection, ou en sélectionnant le ciel et les lumières) : « garde exactement le même cadrage ; La même balustrade, même cadrage, une autre nuit : lumière froide bleu-gris, Paris plus sombre et lointain, pluie fine sur la pierre. »


### 28. `s03.main-lui`

Détourer ce personnage dans l’image maîtresse (agrandie). PNG transparent plein cadre.

- Expression : Doigts détendus, légèrement écartés, hésitants ; la bague argentée visible.
- Repères à placer dans l’atelier : bout.
- Dans le jeu : Translation horizontale pilotée par le doigt du joueur ; légère respiration ; ombre portée générée.

### 29. `s03.main-elle`

Détourer ce personnage dans l’image maîtresse (agrandie). PNG transparent plein cadre.

- Expression : Doigts fins, calmes ; bagues dorées.
- Repères à placer dans l’atelier : bout.
- Dans le jeu : Ch. 1 : s’avance un peu à la fin, puis l’index se soulève (variante). Ch. 6 : recule à chaque approche.

### 30. `s03.main-elle~approche`

Retoucher l’image d’où vient `s03.main-elle` en sélectionnant la zone concernée : « Même main, même place : l’index se soulève légèrement et s’avance vers la gauche. » — puis détourer. PNG transparent plein cadre.

- Expression : L’index se soulève et s’avance de quelques millimètres vers lui.
- Dans le jeu : Fondu quand la main de lui est à 25 % du contact.

### 31. `s03.main-elle~retrait`

Retoucher l’image d’où vient `s03.main-elle` en sélectionnant la zone concernée : « Même main, même place : les doigts se replient doucement, la main commence à se soulever de la pierre. » — puis détourer. PNG transparent plein cadre.

- Expression : Chapitre 6 : les doigts se replient, la main commence à se soulever de la pierre.
- Dans le jeu : Fondu à chaque tentative de rapprochement au chapitre 6.

## s21 — Gros plans de la rupture

*Elle n’est pas méchante : elle a mal aussi. Lui comprend avant qu’elle parle.*

### 32. Image maîtresse s21 (1) — à garder, elle n’entre pas dans le jeu

```text
STYLE — Illustration 2D peinte à la main pour un roman graphique interactif adulte et mélancolique. Gouache et aquarelle sur papier à grain visible, contours délicats au crayon de couleur brun-violet, légèrement irréguliers, jamais noirs. Couleurs pastel désaturées (lavande, rose poudré, bleu ardoise, crème, brun chaud) et illuminations dorées. Lumière de cinéma douce, ombres colorées (violet, bleu), halos chauds autour des lampes. Bords de lavis, pigments qui granulent, petites imperfections. Personnages légèrement stylisés, humains, adultes, très expressifs par le regard et les mains ; ni photoréaliste, ni 3D, ni anime brillant, ni vectoriel lisse. Aucun texte, aucun logo, aucune marque.

ELLE : femme de 35 ans d’origine maghrébine, quelques années de plus que lui (cela se voit avec douceur : pommettes plus dessinées, légers plis rieurs au coin des yeux, posture assurée). Longs cheveux brun très foncé, PARFAITEMENT LISSES (aucune ondulation, aucune boucle, aucun chignon), détachés, jusqu’au milieu du dos, raie sur le côté gauche. Sourcils dessinés, grands yeux en amande brun très foncé, regard profond, longs cils, petit grain de beauté sous l’œil gauche. Teint olive chaud, lèvres pleines rose brun. Créoles dorées, fines bagues dorées (majeur et annulaire). Manteau long brun chocolat, gros pull crème en maille torsadée, grande écharpe crème en grosse maille. Charismatique, drôle, indépendante, jamais froide.

IMAGE MAÎTRESSE de la scène « Gros plans de la rupture ».

Décor et cadrage : Fond flou des lumières de Paris, nuit froide. Fond très flou de lumières de ville la nuit, bleu et or, bokeh, aucune forme nette.

Personnage à sa place (de 23 à 78 % de la largeur, de 5 à 100 % de la hauteur) : Gros plan du visage de la femme de trois-quarts, les yeux pleins de larmes, lèvres qui tremblent, elle regarde en face, digne et triste. Expression : Les yeux pleins de larmes, les lèvres qui tremblent ; elle le regarde en face : « Je ne peux pas. »

Format paysage 1536 × 1024. Images jointes : r00.elle. Mêmes visages et même technique peinte que r00.lui et r00.elle ; suivre les planches pour les visages et les proportions, mais ses cheveux à elle restent parfaitement lisses même si une planche les montre ondulés. Aucun texte.
```

### 33. Image maîtresse s21 (2) — à garder, elle n’entre pas dans le jeu

```text
STYLE — Illustration 2D peinte à la main pour un roman graphique interactif adulte et mélancolique. Gouache et aquarelle sur papier à grain visible, contours délicats au crayon de couleur brun-violet, légèrement irréguliers, jamais noirs. Couleurs pastel désaturées (lavande, rose poudré, bleu ardoise, crème, brun chaud) et illuminations dorées. Lumière de cinéma douce, ombres colorées (violet, bleu), halos chauds autour des lampes. Bords de lavis, pigments qui granulent, petites imperfections. Personnages légèrement stylisés, humains, adultes, très expressifs par le regard et les mains ; ni photoréaliste, ni 3D, ni anime brillant, ni vectoriel lisse. Aucun texte, aucun logo, aucune marque.

LUI : homme de 28 ans, silhouette fine, épaules étroites. Cheveux châtain cuivré (reflets roux à la lumière), ondulés, en bataille, plus volumineux sur le dessus, quelques mèches sur le front. Moustache légère, barbe de trois jours très fine. Yeux bruns doux, sourcils droits, teint clair légèrement rosé, quelques taches de rousseur sur le nez. Pull demi-zip en polaire bleu nuit au col montant, pantalon sombre, bandoulière en cuir brun en travers du torse, appareil photo hybride noir. Une bague argentée à l’annulaire droit. Regard d’admirateur : quand elle est là, il la regarde, elle.

IMAGE MAÎTRESSE de la scène « Gros plans de la rupture ».

Décor et cadrage : Fond flou des lumières de Paris, nuit froide. Fond très flou de lumières de ville la nuit, bleu et or, bokeh, aucune forme nette.

Personnage à sa place (de 23 à 78 % de la largeur, de 5 à 100 % de la hauteur) : Gros plan du visage de l’homme de trois-quarts, il a compris, les yeux qui rougissent, un sourire qui essaie de tenir. Expression : Il a compris. Il ne pleure pas encore ; ses yeux rougissent ; un sourire qui essaie de tenir.

Format paysage 1536 × 1024. Images jointes : r00.lui. Mêmes visages et même technique peinte que r00.lui et r00.elle ; suivre les planches pour les visages et les proportions, mais ses cheveux à elle restent parfaitement lisses même si une planche les montre ondulés. Aucun texte.
```

### 34. `s21.fond`

Retoucher l’image maîtresse : sélectionner tous les personnages, consigne « retire les personnages et reconstitue le décor derrière eux, ne change rien d’autre ».


### 35. `s21.elle`

Détourer ce personnage dans l’image maîtresse (agrandie). PNG transparent plein cadre.

- Expression : Les yeux pleins de larmes, les lèvres qui tremblent ; elle le regarde en face : « Je ne peux pas. »
- Repères à placer dans l’atelier : visage, larme.
- Dans le jeu : Une larme qui coule (générée depuis « larme »), respiration courte, cheveux soulevés par le vent.

### 36. `s21.elle~baisse`

Retoucher l’image d’où vient `s21.elle` (l’image maîtresse) en sélectionnant le visage seulement : « garde tout identique ; change seulement l’expression : elle baisse les yeux, une larme coule. ». Livrer l’image entière, opaque.

- Expression : Elle baisse les yeux.
- Dans le jeu : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.

### 37. `s21.lui`

Détourer ce personnage dans l’image maîtresse (agrandie). PNG transparent plein cadre.

- Expression : Il a compris. Il ne pleure pas encore ; ses yeux rougissent ; un sourire qui essaie de tenir.
- Repères à placer dans l’atelier : visage.

### 38. `s21.lui~larmes`

Retoucher l’image d’où vient `s21.lui` (l’image maîtresse) en sélectionnant le visage seulement : « garde tout identique ; change seulement l’expression : les larmes viennent, sans bruit. ». Livrer l’image entière, opaque.

- Expression : Les larmes viennent, sans bruit.
- Dans le jeu : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.

## s24 — Le balcon, au matin

*Le personnage regarde devant lui. « Je voulais tellement que tu me choisisses. » « J’ai fini par oublier de me choisir moi-même. » « Je ne regrette pas de t’avoir aimée. » Écran noir. Les dernières notes.*

### 39. Image maîtresse s24 — à garder, elle n’entre pas dans le jeu

```text
STYLE — Illustration 2D peinte à la main pour un roman graphique interactif adulte et mélancolique. Gouache et aquarelle sur papier à grain visible, contours délicats au crayon de couleur brun-violet, légèrement irréguliers, jamais noirs. Couleurs pastel désaturées (lavande, rose poudré, bleu ardoise, crème, brun chaud) et illuminations dorées. Lumière de cinéma douce, ombres colorées (violet, bleu), halos chauds autour des lampes. Bords de lavis, pigments qui granulent, petites imperfections. Personnages légèrement stylisés, humains, adultes, très expressifs par le regard et les mains ; ni photoréaliste, ni 3D, ni anime brillant, ni vectoriel lisse. Aucun texte, aucun logo, aucune marque.

LUI : homme de 28 ans, silhouette fine, épaules étroites. Cheveux châtain cuivré (reflets roux à la lumière), ondulés, en bataille, plus volumineux sur le dessus, quelques mèches sur le front. Moustache légère, barbe de trois jours très fine. Yeux bruns doux, sourcils droits, teint clair légèrement rosé, quelques taches de rousseur sur le nez. Pull demi-zip en polaire bleu nuit au col montant, pantalon sombre, bandoulière en cuir brun en travers du torse, appareil photo hybride noir. Une bague argentée à l’annulaire droit. Regard d’admirateur : quand elle est là, il la regarde, elle.

IMAGE MAÎTRESSE de la scène « Le balcon, au matin ».

Décor et cadrage : Plan large depuis l’intérieur : la porte-fenêtre ouverte, le balcon en fer forgé, Paris au lever du jour (rose, or, brume), la tour Eiffel au loin. Petit balcon en fer forgé d’une chambre sous les toits, porte-fenêtre ouverte, Paris au lever du jour d’hiver, ciel rose et or, brume, la tour Eiffel au loin, plante sur le balcon.

Personnage à sa place (de 36 à 65 % de la largeur, de 24 à 100 % de la hauteur) : Lui sur le balcon, de dos, les mains sur la rambarde en fer forgé, il regarde Paris au lever du jour, épaules détendues. Expression : De dos, les mains sur la rambarde, il regarde devant lui ; les épaules libres.

Format paysage 1536 × 1024. Images jointes : r00.lui. Mêmes visages et même technique peinte que r00.lui et r00.elle ; suivre les planches pour les visages et les proportions, mais ses cheveux à elle restent parfaitement lisses même si une planche les montre ondulés. Aucun texte.
```

### 40. `s24.plaque`

Retoucher l’image maîtresse : sélectionner tous les personnages, consigne « retire les personnages et reconstitue le décor derrière eux, ne change rien d’autre ».

- Dans le jeu : Lever du jour (lumière qui monte, générée), oiseaux lointains, fumée des cheminées.

### 41. `s24.lui`

Détourer ce personnage dans l’image maîtresse (agrandie). PNG transparent plein cadre.

- Expression : De dos, les mains sur la rambarde, il regarde devant lui ; les épaules libres.
- Dans le jeu : Respiration lente ; les cheveux bougent dans l’air du matin.
