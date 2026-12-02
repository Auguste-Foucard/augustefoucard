# Tout ce que j’avais — liste des illustrations

> Fichier généré depuis `art/catalogue.json` (la source de vérité, lue par le jeu). Pour la consulter confortablement, déposer des images et régler les repères : ouvrir `atelier.html`.

**198 illustrations** · 26 lieux · 8 chapitres · priorité 1 : 27 · déjà dans la démo jouable : 26

## La toile

- Toutes les images : **3072 × 2048 px** (3:2). ChatGPT, format paysage 1536 × 1024, puis agrandissement ×2 (×4 pour les calques « zoomables »).
- Tout ce qui compte (visages, mains, regards, objets de l’histoire) doit tenir dans le rectangle central de 2730 × 1400 px (x 171 → 2901, y 324 → 1724). Les bords ne servent qu’au décor : ils sont coupés sur iPhone (haut et bas) et sur iPad (gauche et droite).
- Formats : PNG en sortie de ChatGPT ; le script `scripts/tcja/prepare_art.py` produit les WebP du jeu.

## Le procédé

- 1. Commencer par les planches de référence (REF) et les garder : on les joint à CHAQUE demande ChatGPT avec la phrase « mêmes personnages, même style que les images jointes ».
- 2. Pour chaque lieu, générer d’abord l’IMAGE MAÎTRESSE (décor + personnages, cadrage définitif) en 1536 × 1024.
- 3. PLAQUE (décor seul) : retoucher l’image maîtresse dans ChatGPT en sélectionnant les personnages, avec la consigne « retire les personnages et reconstitue le décor derrière, ne change rien d’autre ».
- 4. CALQUES PERSONNAGES : détourer les personnages dans l’image maîtresse (Photopea, gratuit : Sélection › Sujet, puis affiner les cheveux ; ou remove.bg). Exporter en PNG transparent PLEIN CADRE (même taille que la plaque, personnage à sa place) : le jeu recadre seul.
- 5. VARIANTES D’EXPRESSION : retoucher l’image maîtresse en ne sélectionnant QUE le visage (et les mains si demandé), consigne « garde tout identique, change seulement l’expression : … ». Exporter l’image entière, opaque : le jeu ne prend que la zone du visage et fond les bords.
- 6. AGRANDIR ×2 toutes les images opaques AVANT de détourer (Upscayl, gratuit, modèle « Digital Art » ou « High Fidelity ») pour obtenir 3072 × 2048. Les calques marqués « zoomable » (vus dans le viseur de l’appareil) : ×4, soit 6144 × 4096.
- 7. Nommer chaque fichier avec son identifiant (ex. s01.elle.arret.png) et le déposer dans l’atelier (atelier.html) pour le voir aussitôt dans la scène, placer ses repères, puis le copier dans art-src/ et lancer scripts/tcja/prepare_art.py.
- Conseil : rester dans la même conversation ChatGPT pour toutes les images d’un même lieu ; si un visage dérive, rejoindre la planche REF et demander « corrige le visage pour qu’il corresponde exactement à la planche jointe ».

## Le style (à coller au début de chaque demande)

> Illustration 2D peinte à la main pour un roman graphique interactif adulte et mélancolique. Gouache et aquarelle sur papier à grain visible, contours délicats au crayon de couleur brun-violet, légèrement irréguliers, jamais noirs. Couleurs pastel désaturées (lavande, rose poudré, bleu ardoise, crème, brun chaud) et illuminations dorées. Lumière de cinéma douce, ombres colorées (violet, bleu), halos chauds autour des lampes. Bords de lavis, pigments qui granulent, petites imperfections. Personnages légèrement stylisés, humains, adultes, très expressifs par le regard et les mains ; ni photoréaliste, ni 3D, ni anime brillant, ni vectoriel lisse. Aucun texte, aucun logo, aucune marque.

## Les personnages

> LUI : homme de 28 ans, silhouette fine, épaules étroites. Cheveux châtain cuivré (reflets roux à la lumière), ondulés, en bataille, plus volumineux sur le dessus, quelques mèches sur le front. Moustache légère, barbe de trois jours très fine. Yeux bruns doux, sourcils droits, teint clair légèrement rosé, quelques taches de rousseur sur le nez. Pull demi-zip en polaire bleu nuit au col montant, pantalon sombre, bandoulière en cuir brun en travers du torse, appareil photo hybride noir. Une bague argentée à l’annulaire droit. Regard d’admirateur : quand elle est là, il la regarde, elle.

> ELLE : femme de 35 ans d’origine maghrébine, quelques années de plus que lui (cela se voit avec douceur : pommettes plus dessinées, légers plis rieurs au coin des yeux, posture assurée). Longs cheveux brun très foncé, PARFAITEMENT LISSES (aucune ondulation, aucune boucle, aucun chignon), détachés, jusqu’au milieu du dos, raie sur le côté gauche. Sourcils dessinés, grands yeux en amande brun très foncé, regard profond, longs cils, petit grain de beauté sous l’œil gauche. Teint olive chaud, lèvres pleines rose brun. Créoles dorées, fines bagues dorées (majeur et annulaire). Manteau long brun chocolat, gros pull crème en maille torsadée, grande écharpe crème en grosse maille. Charismatique, drôle, indépendante, jamais froide.

## Les chapitres

- **Ouverture — Ouverture** (30 s) : Ouverture et interface (t00)
- **Chapitre 1 — Toi** (4 min) : Rue de Montmartre — la rencontre (s01) · La terrasse chauffée du café — premières conversations (s02) · La balustrade — les mains (s03) · Les marches du Sacré-Cœur — assis, de dos (s04)
- **Chapitre 2 — Je ne suis pas prête** (3 min) : Le métro aérien, la nuit (s05) · L’appartement de lui (s06) · Le carnet (s07)
- **Chapitre 3 — Je te donnerai le monde** (7 min) : La salle de billard (s08) · Les marches du Sacré-Cœur — les photos (s09) · La vitrine de Noël — choisir une surprise (s10) · Emballer le cadeau (s11) · La tour Eiffel scintille (s12) · Sous les illuminations — réchauffer ses mains (s13) · Le cinéma (s14) · Le dîner (s15) · Chez elle — s’endormir (s16)
- **Chapitre 4 — Encore un peu** (3 min 30) : L’appartement de lui (s06) · L’agenda (s17) · Le dîner (s15) · La vitrine de Noël — choisir une surprise (s10)
- **Chapitre 5 — Choisis-moi** (3 min 30) : Le téléphone (s18) · Place de Clichy (s19) · La vitre du café (s20) · Chez elle — s’endormir (s16)
- **Chapitre 6 — Je ne peux pas** (2 min) : Les marches du Sacré-Cœur — assis, de dos (s04) · Gros plans de la rupture (s21) · La balustrade — les mains (s03)
- **Chapitre 7 — Partout, sauf ici** (4 min) : L’appartement de lui (s06) · Rue de Montmartre — la rencontre (s01) · La salle de billard (s08) · Place de Clichy (s19) · Sous les illuminations — réchauffer ses mains (s13) · La tour Eiffel scintille (s12) · L’album (s22) · Le carnet (s07)
- **Chapitre 8 — Moi aussi** (3 min) : L’appartement de lui (s06) · Le dessin retrouvé (s23) · Le balcon, au matin (s24)

## r00 — Planches de référence

*à produire en premier* · 

**Intention.** Fixer une fois pour toutes les visages, les silhouettes, les mains, les tenues et la palette.

### `r00.lui` — Référence · priorité 1

- **Dimensions** : 1536 × 1024 px
- **Format** : PNG opaque 1536 × 1024 (tel que sorti de ChatGPT)
- **Fichier** : `art/r00/lui.webp`
- **Cadrage** : Planche de personnage sur fond papier crème : quatre vues en pied (face, trois-quarts, profil, dos) + un gros plan du visage de trois-quarts.
- **Personnages** : Lui seul.
- **Expression et posture** : Neutre et doux ; un léger sourire sur le gros plan.
- **Description pour ChatGPT** : Planche de personnage (model sheet) : le même homme vu de face, de trois-quarts, de profil et de dos, en pied, plus un gros plan de son visage. Fond papier crème uni. Tenue : pull demi-zip bleu nuit, pantalon sombre, bandoulière en cuir, appareil photo à la main sur une des vues.

### `r00.elle` — Référence · priorité 1

- **Dimensions** : 1536 × 1024 px
- **Format** : PNG opaque 1536 × 1024
- **Fichier** : `art/r00/elle.webp`
- **Cadrage** : Planche de personnage : face, trois-quarts, profil, dos (pour la longueur des cheveux), + gros plan du visage de trois-quarts.
- **Personnages** : Elle seule.
- **Expression et posture** : Neutre, assurée, un sourire à peine esquissé ; sur le gros plan, le regard profond.
- **Description pour ChatGPT** : Planche de personnage (model sheet) : la même femme vue de face, de trois-quarts, de profil et de dos, en pied, plus un gros plan de son visage. Fond papier crème uni. Tenue : manteau long brun chocolat ouvert, pull crème torsadé, grande écharpe crème.

### `r00.expressions-lui` — Référence · priorité 1

- **Dimensions** : 1536 × 1024 px
- **Format** : PNG opaque 1536 × 1024
- **Fichier** : `art/r00/expressions-lui.webp`
- **Cadrage** : Grille de 12 têtes de trois-quarts, même angle, même lumière.
- **Personnages** : Lui.
- **Expression et posture** : Admiratif (il la regarde) ; rire franc ; sourire timide ; concentré (il vise) ; espoir ; inquiétude ; attente (il regarde son téléphone) ; jalousie retenue ; épuisement ; chagrin, yeux rouges ; larmes silencieuses ; apaisé, regard au loin.
- **Description pour ChatGPT** : Planche d’expressions : 12 têtes du même homme, même angle de trois-quarts, en grille 4 × 3, fond papier crème. Expressions : admiratif, rire, sourire timide, concentré, espoir, inquiétude, attente, jalousie retenue, épuisement, chagrin, larmes silencieuses, apaisé.

### `r00.expressions-elle` — Référence · priorité 1

- **Dimensions** : 1536 × 1024 px
- **Format** : PNG opaque 1536 × 1024
- **Fichier** : `art/r00/expressions-elle.webp`
- **Cadrage** : Grille de 12 têtes de trois-quarts, même angle, même lumière.
- **Personnages** : Elle.
- **Expression et posture** : Amusée (sourcil levé) ; rire, yeux fermés ; émerveillée (lumières) ; tendre ; curieuse ; sérieuse et sincère ; gênée, yeux baissés ; distraite (pensées ailleurs) ; fatiguée ; triste ; en larmes ; douce résignation.
- **Description pour ChatGPT** : Planche d’expressions : 12 têtes de la même femme, même angle de trois-quarts, en grille 4 × 3, fond papier crème. Expressions : amusée, rire yeux fermés, émerveillée, tendre, curieuse, sérieuse et sincère, gênée yeux baissés, distraite, fatiguée, triste, en larmes, douce résignation.

### `r00.mains` — Référence · priorité 1

- **Dimensions** : 1536 × 1024 px
- **Format** : PNG opaque 1536 × 1024
- **Fichier** : `art/r00/mains.webp`
- **Cadrage** : Études de mains, grandeur nature dans la page.
- **Personnages** : Leurs mains : lui (claires, fines, bague argentée, manche bleu nuit) ; elle (olive chaud, plus fines, ongles nus, bagues dorées, manche en maille crème).
- **Expression et posture** : Posées à plat ; qui se cherchent ; doigts qui se touchent ; mains jointes ; elle qui retire sa main ; mains autour d’une tasse ; main qui tient un crayon ; main qui tient l’appareil.
- **Description pour ChatGPT** : Planche d’études de mains, dessin peint au crayon et aquarelle : les mains d’un homme (claires, fines, bague argentée, manche de pull bleu nuit) et d’une femme (teint olive, plus fines, bagues dorées, manche de pull crème en grosse maille) dans huit poses : posées à plat, qui se cherchent, auriculaire contre index, mains jointes, main qui se retire, autour d’une tasse, qui tient un crayon, qui tient un appareil photo.

### `r00.tenues` — Référence

- **Dimensions** : 1536 × 1024 px
- **Format** : PNG opaque 1536 × 1024
- **Fichier** : `art/r00/tenues.webp`
- **Cadrage** : Les deux personnages en pied, quatre tenues chacun.
- **Personnages** : Lui et elle.
- **Expression et posture** : Neutres.
- **Description pour ChatGPT** : Planche de tenues pour les deux personnages, en pied, fond papier : LUI — 1) pull demi-zip bleu nuit et bandoulière, 2) manteau de laine gris sur le pull (sorties du soir), 3) chemise blanche et veste sombre (dîner), 4) t-shirt gris et sweat (chez lui). ELLE — 1) manteau brun, pull et écharpe crème, 2) robe noire simple et créoles (dîner), 3) grand pull crème et chaussettes (chez elle), 4) trench beige et sac en cuir (journée de travail).

### `r00.charte` — Référence · priorité 1

- **Dimensions** : 1536 × 1024 px
- **Format** : PNG opaque 1536 × 1024
- **Fichier** : `art/r00/charte.webp`
- **Cadrage** : Image de style (style frame) qui sert d’étalon de couleur et de matière.
- **Personnages** : Lui et elle, petits, de dos, sous les guirlandes.
- **Description pour ChatGPT** : Image étalon de style : une rue de Paris la nuit avant Noël, guirlandes dorées, pavés mouillés, deux silhouettes de dos bras dessus bras dessous. Montrer clairement la matière : papier à grain, lavis d’aquarelle, gouache, traits de crayon visibles.

## t00 — Ouverture et interface

*jouable (avec texture générée par défaut)* · chapitres 0

**Intention.** Une page de carnet, la neige derrière la vitre : on entre dans un souvenir.

**Interaction.** Toucher pour commencer (déverrouille le son sur iPhone).

**Musique.** Le motif seul, au piano.

### `t00.titre` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/t00/titre.webp`
- **Cadrage** : Plan rapproché d’un rebord de fenêtre intérieur la nuit : un carnet fermé, un crayon, une tasse, un vieil appareil photo ; derrière la vitre, les toits de Paris sous la neige, très flous. Laisser le tiers central supérieur calme : le titre s’y écrit.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Animations** : Neige qui tombe derrière la vitre (générée), vapeur de la tasse (générée), lumière des fenêtres lointaines qui respire.
- **Déclinaisons** : Aucune.
- **Repères** : fenetre (300, 0, 2400, 1270) ; titre (700, 140, 1700, 560) ; vapeur (2140, 1180) ; bougie (95, 1480)
- **Description pour ChatGPT** : Rebord de fenêtre intérieur la nuit avant Noël : carnet de dessin fermé à couverture de toile, crayon, tasse fumante, appareil photo ; derrière la vitre embuée, toits de Paris sous la neige, flous et dorés. Composition calme, place pour un titre en haut au centre.

### `t00.papier` — Interface · priorité 1

- **Dimensions** : 2048 × 2048 px
- **Format** : PNG opaque 2048 × 2048, RACCORDABLE (motif sans couture)
- **Fichier** : `art/t00/papier.webp`
- **Cadrage** : Texture de papier aquarelle crème, grain fin, quelques fibres, très faible contraste.
- **Animations** : Superposée à tout le jeu en mode « produit » ; légère « respiration » du grain (décalage toutes les 0,16 s).
- **Déclinaisons** : Une seule. (En attendant : texture générée par le code.)
- **Description pour ChatGPT** : Texture de papier aquarelle crème vue de face, grain fin et régulier, quelques fibres, éclairage uniforme, aucun objet, motif raccordable sans couture.

### `t00.polaroid` — Interface

- **Dimensions** : 1200 × 1440 px
- **Format** : PNG transparent
- **Fichier** : `art/t00/polaroid.webp`
- **Cadrage** : Cadre de photo instantanée vide (blanc cassé, légèrement gondolé), ouverture transparente 1040 × 1040 en haut.
- **Animations** : Sort de l’appareil, se développe (sépia → couleurs), puis rejoint l’album.
- **Description pour ChatGPT** : Cadre de photo instantanée vide, papier blanc cassé légèrement gondolé et taché, vu de face, ouverture carrée transparente, ombre douce.

### `t00.gestes` — Interface

- **Dimensions** : 1536 × 256 px
- **Format** : PNG transparent, 6 pictogrammes de 256 × 256 alignés
- **Fichier** : `art/t00/gestes.webp`
- **Cadrage** : Six petits gestes dessinés au crayon : glisser, maintenir, toucher, dessiner, rapprocher (deux doigts), tourner la page.
- **Personnages** : Une main stylisée au trait.
- **Animations** : Apparition en fondu, mouvement en boucle. (En attendant : cercles dessinés par le code.)
- **Description pour ChatGPT** : Six pictogrammes dessinés au crayon sur fond transparent, une main au trait très simple : glisser, maintenir, toucher, dessiner, rapprocher deux doigts, tourner une page.

### `t00.vignette-ch1` — Interface

- **Dimensions** : 1200 × 800 px
- **Format** : PNG transparent
- **Fichier** : `art/t00/vignette-ch1.webp`
- **Cadrage** : Petite vignette au crayon et lavis léger pour la carte du chapitre : un appareil photo.
- **Animations** : Se dessine (fondu par balayage) sous le titre du chapitre.
- **Description pour ChatGPT** : Petite vignette dessinée au crayon avec un lavis d’aquarelle très léger, sur fond transparent : un appareil photo. Beaucoup d’air autour.

### `t00.vignette-ch2` — Interface

- **Dimensions** : 1200 × 800 px
- **Format** : PNG transparent
- **Fichier** : `art/t00/vignette-ch2.webp`
- **Cadrage** : Petite vignette au crayon et lavis léger pour la carte du chapitre : un ticket de métro plié.
- **Animations** : Se dessine (fondu par balayage) sous le titre du chapitre.
- **Description pour ChatGPT** : Petite vignette dessinée au crayon avec un lavis d’aquarelle très léger, sur fond transparent : un ticket de métro plié. Beaucoup d’air autour.

### `t00.vignette-ch3` — Interface

- **Dimensions** : 1200 × 800 px
- **Format** : PNG transparent
- **Fichier** : `art/t00/vignette-ch3.webp`
- **Cadrage** : Petite vignette au crayon et lavis léger pour la carte du chapitre : une boule à neige de Paris.
- **Animations** : Se dessine (fondu par balayage) sous le titre du chapitre.
- **Description pour ChatGPT** : Petite vignette dessinée au crayon avec un lavis d’aquarelle très léger, sur fond transparent : une boule à neige de Paris. Beaucoup d’air autour.

### `t00.vignette-ch4` — Interface

- **Dimensions** : 1200 × 800 px
- **Format** : PNG transparent
- **Fichier** : `art/t00/vignette-ch4.webp`
- **Cadrage** : Petite vignette au crayon et lavis léger pour la carte du chapitre : une tirelire en verre presque vide.
- **Animations** : Se dessine (fondu par balayage) sous le titre du chapitre.
- **Description pour ChatGPT** : Petite vignette dessinée au crayon avec un lavis d’aquarelle très léger, sur fond transparent : une tirelire en verre presque vide. Beaucoup d’air autour.

### `t00.vignette-ch5` — Interface

- **Dimensions** : 1200 × 800 px
- **Format** : PNG transparent
- **Fichier** : `art/t00/vignette-ch5.webp`
- **Cadrage** : Petite vignette au crayon et lavis léger pour la carte du chapitre : un téléphone posé, écran éteint.
- **Animations** : Se dessine (fondu par balayage) sous le titre du chapitre.
- **Description pour ChatGPT** : Petite vignette dessinée au crayon avec un lavis d’aquarelle très léger, sur fond transparent : un téléphone posé, écran éteint. Beaucoup d’air autour.

### `t00.vignette-ch6` — Interface

- **Dimensions** : 1200 × 800 px
- **Format** : PNG transparent
- **Fichier** : `art/t00/vignette-ch6.webp`
- **Cadrage** : Petite vignette au crayon et lavis léger pour la carte du chapitre : deux mains qui ne se touchent pas.
- **Animations** : Se dessine (fondu par balayage) sous le titre du chapitre.
- **Description pour ChatGPT** : Petite vignette dessinée au crayon avec un lavis d’aquarelle très léger, sur fond transparent : deux mains qui ne se touchent pas. Beaucoup d’air autour.

### `t00.vignette-ch7` — Interface

- **Dimensions** : 1200 × 800 px
- **Format** : PNG transparent
- **Fichier** : `art/t00/vignette-ch7.webp`
- **Cadrage** : Petite vignette au crayon et lavis léger pour la carte du chapitre : une photo instantanée retournée.
- **Animations** : Se dessine (fondu par balayage) sous le titre du chapitre.
- **Description pour ChatGPT** : Petite vignette dessinée au crayon avec un lavis d’aquarelle très léger, sur fond transparent : une photo instantanée retournée. Beaucoup d’air autour.

### `t00.vignette-ch8` — Interface

- **Dimensions** : 1200 × 800 px
- **Format** : PNG transparent
- **Fichier** : `art/t00/vignette-ch8.webp`
- **Cadrage** : Petite vignette au crayon et lavis léger pour la carte du chapitre : un crayon de couleur taillé.
- **Animations** : Se dessine (fondu par balayage) sous le titre du chapitre.
- **Description pour ChatGPT** : Petite vignette dessinée au crayon avec un lavis d’aquarelle très léger, sur fond transparent : un crayon de couleur taillé. Beaucoup d’air autour.

### `t00.icone` — Interface

- **Dimensions** : 1024 × 1024 px
- **Format** : PNG opaque 1024 × 1024
- **Fichier** : `art/t00/icone.webp`
- **Cadrage** : Icône de l’application : deux mains qui se cherchent sur une pierre enneigée, fond lavande.
- **Personnages** : Leurs mains.
- **Description pour ChatGPT** : Icône carrée : deux mains (lui, elle) qui se cherchent sans se toucher, sur une pierre légèrement enneigée, fond nuit lavande, guirlande floue.

## s01 — Rue de Montmartre — la rencontre

*jouable* · chapitres 1, 7

**Lieu.** Une rue pavée qui monte vers le Sacré-Cœur, à l’heure bleue, quelques jours avant Noël.

**Intention.** Il photographie la basilique. Elle entre dans le cadre. Il ne photographiera plus jamais la basilique.

**Interaction.** Glisser pour viser (vue à travers l’appareil, ×2,3). Elle arrive ; quand son visage est dans le cadre, maintenir pour faire la mise au point : elle sent le regard, se tourne, sourit ; relâcher pour déclencher. Puis elle s’approche : « Tu me montres ? » — toucher l’écran de l’appareil. « Tu as raté le Sacré-Cœur. » — « Non. »  Chapitre 7 : même cadrage, sans elle, couleurs froides.

**Musique.** Rencontre : piano seul qui attend ; le thème commence quand elle entre dans le cadre ; le motif quand elle se tourne.

### `s01.plaque` — Plaque (décor) · priorité 1 · dans la démo

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s01/plaque.webp`
- **Cadrage** : Plan large, objectif moyen, caméra à hauteur d’homme. La rue pavée monte vers le fond ; le Sacré-Cœur, éclairé, au centre haut (vers x 1700, y 250–750). À droite, un petit café à store bordeaux festonné, vitrine dorée, ardoise, tables rondes et bougies ; jardinière de petits sapins à lumières au premier plan droit. Guirlandes d’ampoules en travers de la rue, réverbères parisiens, arbres nus avec quelques feuilles dorées, pavés mouillés qui reflètent les lumières. Laisser libre le tiers gauche du premier plan (il y sera, de dos) et le milieu droit (elle s’y arrêtera).
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Calques à séparer** : Séparer : s01.avant (la jardinière de sapins du premier plan droit). Tout le reste reste dans la plaque.
- **Animations** : Neige (générée), scintillement des guirlandes et respiration des réverbères (carte de lumière extraite automatiquement des zones claires), reflets qui frémissent, flou de profondeur dans le viseur (généré).
- **Déclinaisons** : s01.plaque-froide (chapitre 7).
- **Description pour ChatGPT** : Rue pavée de Montmartre qui monte vers le Sacré-Cœur éclairé, à l’heure bleue, quelques jours avant Noël. À droite un petit café au store bordeaux festonné, vitrine dorée, tables rondes et bougies, une jardinière de petits sapins lumineux au premier plan. Guirlandes d’ampoules dorées en travers de la rue, réverbères, pavés mouillés qui reflètent les lumières, quelques passants lointains, neige très légère.

### `s01.plaque-froide` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s01/plaque-froide.webp`
- **Cadrage** : Strictement le même cadrage que s01.plaque.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Animations** : Pluie (générée), souvenir : la silhouette d’elle (s01.elle.arret) réapparaît en sépia quelques secondes.
- **Déclinaisons** : Le jeu fond s01.plaque-froide → s01.plaque quand un souvenir revient (« les couleurs reviennent un instant »).
- **Description pour ChatGPT** : La même rue, au même endroit, quelques jours plus tard : même cadrage exact, mais lumière froide bleu-gris, pluie fine au lieu de la neige, moins de fenêtres allumées, café à moitié vide. Les guirlandes de Noël sont toujours là. Toujours beau, mais plus lointain.

### `s01.avant` — Calque · priorité 1 · dans la démo

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s01/avant.webp`
- **Cadrage** : Premier plan droit : jardinière en bois (x 2150 → 3072, y 1550 → 2048) et petits sapins ornés de lumières.
- **Personnages** : Aucun.
- **Animations** : Petites ampoules qui scintillent (générées). Elle passe DERRIÈRE ce calque (il cache ses jambes).
- **Place dans le cadre** : x 2150, y 1500, 922 × 548 px
- **Description pour ChatGPT** : Détourer la jardinière du premier plan de l’image maîtresse.

### `s01.lui` — Calque · priorité 1 · dans la démo

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s01/lui.webp`
- **Cadrage** : Premier plan gauche, de dos, trois-quarts : sa tête vers x 650, y 760 ; il tient l’appareil à hauteur des yeux, l’écran de l’appareil bien visible et tourné vers nous (rectangle sombre d’environ 250 × 160 px vers x 930, y 980). Coupé à la taille par le bas du cadre.
- **Personnages** : Lui.
- **Expression et posture** : On ne voit pas son visage : la nuque, une oreille, une pointe de moustache. Posture concentrée, un peu penchée vers l’avant.
- **Animations** : Respiration ; il disparaît en fondu quand on passe dans le viseur ; l’écran de l’appareil affiche ce qu’il vise.
- **Déclinaisons** : s01.lui-montre (il baisse l’appareil pour lui montrer l’écran) ; au chapitre 7, s01.lui-seul.
- **Place dans le cadre** : x -40, y 500, 1400 × 1548 px
- **Repères** : ecran (614, 690, 194, 182) ; tete (440, 320)
- **Description pour ChatGPT** : Lui, de dos et de trois-quarts au premier plan gauche, coupé à la taille, l’appareil photo levé à hauteur des yeux ; l’écran arrière de l’appareil est visible, ÉCRAN NOIR UNI (le jeu y affiche la visée en direct).

### `s01.lui-montre` — Calque · dans la démo

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s01/lui-montre.webp`
- **Cadrage** : Même place que s01.lui.
- **Personnages** : Lui.
- **Expression et posture** : Il a baissé l’appareil et le tend un peu vers la droite, vers elle ; on devine un sourire timide sur sa joue.
- **Animations** : Fondu enchaîné depuis s01.lui quand le joueur touche l’appareil.
- **Place dans le cadre** : x -40, y 500, 1400 × 1548 px
- **Repères** : ecran (614, 690, 194, 182) ; tete (440, 320)
- **Description pour ChatGPT** : Même personnage, même place : il baisse l’appareil photo à hauteur de poitrine et tourne l’écran vers la femme à droite (écran noir uni).

### `s01.lui-seul` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s01/lui-seul.webp`
- **Cadrage** : Même place, chapitre 7.
- **Personnages** : Lui.
- **Expression et posture** : L’appareil pend à son cou ; mains dans les poches ; épaules basses, tête légèrement inclinée vers l’endroit où elle se tenait.
- **Place dans le cadre** : x -40, y 500, 1400 × 1548 px
- **Description pour ChatGPT** : Même homme, même place, de dos : l’appareil pend contre sa poitrine, les mains dans les poches, les épaules basses, sous la pluie fine.

### `s01.elle.marche` — Calque · priorité 1 · dans la démo

- **Dimensions** : 3072 × 2048 px — zoomable (vu dans le viseur) : fournir aussi en ×2, 6144 × 4096
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s01/elle-marche.webp`
- **Cadrage** : Plan moyen, milieu droit, derrière la jardinière : elle marche vers la gauche le long du café, de trois-quarts, visible de la tête à la taille (x 2280 → 2840, y 1000 → 2048).
- **Personnages** : Elle.
- **Expression et posture** : Elle marche sans le voir, le regard sur la rue, l’écharpe qui flotte un peu, les mains dans les poches de son manteau.
- **Animations** : Elle entre par la droite et glisse vers sa place (translation + petit rebond de pas, 1,7 pas/s) ; bruit de talons sur les pavés.
- **Place dans le cadre** : x 2280, y 960, 600 × 1088 px
- **Repères** : visage (1950, 510, 300, 400)
- **Description pour ChatGPT** : La femme de trois-quarts, en marche vers la gauche, le long du café, de la tête à la taille, regard sur la rue devant elle, écharpe qui flotte.

### `s01.elle.arret` — Calque · priorité 1 · dans la démo

- **Dimensions** : 3072 × 2048 px — zoomable (vu dans le viseur) : fournir aussi en ×2, 6144 × 4096
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s01/elle-arret.webp`
- **Cadrage** : Même place que s01.elle.marche, arrêtée.
- **Personnages** : Elle.
- **Expression et posture** : Arrêtée, le visage levé vers les guirlandes, émerveillée, un sourire à peine.
- **Animations** : Respiration (le buste se soulève de 0,6 %, pivot à la taille, cycle 3,5 à 4,5 s), micro-balancement de la tête (±0,5°), clignement des yeux toutes les 3 à 6 s (variante « cligne »). Elle est zoomable : vue à travers l’appareil, net/flou selon la mise au point.
- **Place dans le cadre** : x 2280, y 960, 600 × 1088 px
- **Repères** : visage (1950, 510, 300, 400)
- **Description pour ChatGPT** : La même femme, arrêtée au même endroit, de trois-quarts, le visage levé vers les guirlandes dorées au-dessus de la rue, émerveillée, un sourire à peine.

### `s01.elle.arret~tourne` — Variante · dans la démo

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s01/elle-arret--tourne.webp`
- **Base** : `s01.elle.arret`
- **Cadrage** : Identique à s01.elle.arret (même image, même position).
- **Personnages** : Elle.
- **Expression et posture** : Elle tourne les yeux vers l’objectif (vers lui) : surprise douce, sourcils légèrement levés, lèvres entrouvertes.
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change seulement le visage : elle tourne les yeux vers nous (l’objectif), surprise douce, sourcils un peu levés.

### `s01.elle.arret~sourire` — Variante · dans la démo

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s01/elle-arret--sourire.webp`
- **Base** : `s01.elle.arret`
- **Cadrage** : Identique à s01.elle.arret (même image, même position).
- **Personnages** : Elle.
- **Expression et posture** : Elle sourit franchement à l’objectif, yeux plissés de rire, une joie qui la surprend elle-même.
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change seulement le visage : elle sourit franchement vers nous, yeux plissés par le rire.

### `s01.elle.arret~cligne` — Variante · dans la démo

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s01/elle-arret--cligne.webp`
- **Base** : `s01.elle.arret`
- **Cadrage** : Identique à s01.elle.arret (même image, même position).
- **Personnages** : Elle.
- **Expression et posture** : Paupières closes (clignement).
- **Animations** : Affichée 120 ms toutes les 3 à 6 s.
- **Description pour ChatGPT** : Change seulement le visage : mêmes traits, paupières fermées.

### `s01.elle.proche` — Calque · priorité 1 · dans la démo

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s01/elle-proche.webp`
- **Cadrage** : Elle s’est approchée : plan rapproché, milieu droit, visible de la tête à la poitrine (x 1980 → 2740, y 820 → 2048), tournée vers lui (vers la gauche).
- **Personnages** : Elle.
- **Expression et posture** : Curieuse et amusée, un sourcil levé, la tête légèrement penchée : « Tu me montres ? »
- **Animations** : Respiration (le buste se soulève de 0,6 %, pivot à la taille, cycle 3,5 à 4,5 s), micro-balancement de la tête (±0,5°), clignement des yeux toutes les 3 à 6 s (variante « cligne »). Arrive en fondu + léger zoom depuis s01.elle.arret.
- **Place dans le cadre** : x 1980, y 800, 780 × 1248 px
- **Repères** : visage (2160, 880, 300, 330)
- **Description pour ChatGPT** : La même femme, plus proche, de la tête à la poitrine, tournée vers l’homme à gauche, curieuse et amusée, un sourcil levé, tête penchée.

### `s01.elle.proche~regarde` — Variante · dans la démo

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s01/elle-proche--regarde.webp`
- **Base** : `s01.elle.proche`
- **Cadrage** : Identique à s01.elle.proche (même image, même position).
- **Personnages** : Elle.
- **Expression et posture** : Elle baisse les yeux vers l’écran de l’appareil, attentive.
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change seulement le visage : elle baisse les yeux vers l’écran de l’appareil, attentive.

### `s01.elle.proche~rit` — Variante · dans la démo

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s01/elle-proche--rit.webp`
- **Base** : `s01.elle.proche`
- **Cadrage** : Identique à s01.elle.proche (même image, même position).
- **Personnages** : Elle.
- **Expression et posture** : Elle rit, une main à moitié devant la bouche (inclure la main dans la sélection) : « Tu as raté le Sacré-Cœur. »
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change le visage et la main droite : elle rit, la main à moitié devant la bouche.

### `s01.elle.proche~tendre` — Variante · dans la démo

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s01/elle-proche--tendre.webp`
- **Base** : `s01.elle.proche`
- **Cadrage** : Identique à s01.elle.proche (même image, même position).
- **Personnages** : Elle.
- **Expression et posture** : Après « Non. » : elle le regarde, touchée, silencieuse, un sourire très doux.
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change seulement le visage : elle le regarde, touchée, silencieuse, sourire très doux.

### `s01.elle.proche~cligne` — Variante · dans la démo

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s01/elle-proche--cligne.webp`
- **Base** : `s01.elle.proche`
- **Cadrage** : Identique à s01.elle.proche (même image, même position).
- **Personnages** : Elle.
- **Expression et posture** : Paupières closes (clignement).
- **Animations** : 120 ms toutes les 3 à 6 s.
- **Description pour ChatGPT** : Change seulement le visage : paupières fermées.

## s02 — La terrasse chauffée du café — premières conversations

*à développer* · chapitres 1

**Lieu.** Le même café, à l’intérieur de la terrasse vitrée, un vin chaud chacun.

**Intention.** Les premiers regards. Il ne sait pas où poser les yeux ; elle, si.

**Interaction.** Le regard : glisser lentement entre ses yeux à elle, ses mains, la vitre. La regarder trop longtemps la fait sourire et détourner les yeux ; regarder ailleurs la fait le chercher du regard. Ses phrases à elle (drôles, courtes) s’écrivent au fil des regards. Rapprocher les deux tasses pour trinquer.

**Musique.** Rencontre, thème A ; les violons entrent au premier rire partagé.

### `s02.plaque` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s02/plaque.webp`
- **Cadrage** : Plan moyen de profil sur une petite table ronde contre la vitre de la terrasse : lui à gauche, elle à droite (absents de la plaque). Dehors, derrière la vitre embuée, la rue de Montmartre et ses guirlandes, floues.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Calques à séparer** : Séparer : s02.tasses (les deux verres de vin chaud, pour trinquer).
- **Animations** : Vapeur (générée), buée qui respire, flamme de la bougie (générée).
- **Description pour ChatGPT** : Intérieur de terrasse vitrée d’un café parisien la nuit : petite table ronde en marbre contre la vitre embuée, deux chaises bistrot, bougie, dehors la rue et les guirlandes floues. Plan de profil, chaud, intime. Sans personnages.

### `s02.lui` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s02/lui.webp`
- **Cadrage** : Assis à gauche, de profil droit, coudes sur la table.
- **Personnages** : Lui (manteau gris ouvert sur le pull).
- **Expression et posture** : Il la regarde, admiratif, un peu intimidé.
- **Animations** : Respiration (le buste se soulève de 0,6 %, pivot à la taille, cycle 3,5 à 4,5 s), micro-balancement de la tête (±0,5°), clignement des yeux toutes les 3 à 6 s (variante « cligne »).
- **Place dans le cadre** : x 300, y 500, 1100 × 1548 px
- **Repères** : visage (700, 700, 260, 300)
- **Description pour ChatGPT** : Lui, assis à gauche de la table, de profil, coudes sur la table, la regarde, admiratif et un peu intimidé.

### `s02.lui~rit` — Variante

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s02/lui--rit.webp`
- **Base** : `s02.lui`
- **Cadrage** : Identique à s02.lui (même image, même position).
- **Personnages** : Lui (manteau gris ouvert sur le pull).
- **Expression et posture** : Il rit, la tête un peu en arrière.
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change seulement le visage : il rit.

### `s02.lui~detourne` — Variante

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s02/lui--detourne.webp`
- **Base** : `s02.lui`
- **Cadrage** : Identique à s02.lui (même image, même position).
- **Personnages** : Lui (manteau gris ouvert sur le pull).
- **Expression et posture** : Il baisse les yeux vers sa tasse, gêné, sourire en coin.
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change seulement le visage : il baisse les yeux vers sa tasse, gêné.

### `s02.elle` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s02/elle.webp`
- **Cadrage** : Assise à droite, de trois-quarts vers lui, les deux mains autour de son verre.
- **Personnages** : Elle (manteau sur les épaules).
- **Expression et posture** : Amusée, elle le jauge, un sourcil levé.
- **Animations** : Respiration (le buste se soulève de 0,6 %, pivot à la taille, cycle 3,5 à 4,5 s), micro-balancement de la tête (±0,5°), clignement des yeux toutes les 3 à 6 s (variante « cligne »).
- **Place dans le cadre** : x 1700, y 450, 1100 × 1598 px
- **Repères** : visage (2100, 650, 280, 320) ; mains (2050, 1300, 300, 200)
- **Description pour ChatGPT** : Elle, assise à droite, de trois-quarts vers lui, les deux mains autour d’un verre de vin chaud, amusée, un sourcil levé.

### `s02.elle~rit` — Variante

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s02/elle--rit.webp`
- **Base** : `s02.elle`
- **Cadrage** : Identique à s02.elle (même image, même position).
- **Personnages** : Elle (manteau sur les épaules).
- **Expression et posture** : Elle rit, yeux fermés, épaules qui se soulèvent.
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change seulement le visage : elle rit, yeux fermés, épaules qui se soulèvent.

### `s02.elle~regarde` — Variante

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s02/elle--regarde.webp`
- **Base** : `s02.elle`
- **Cadrage** : Identique à s02.elle (même image, même position).
- **Personnages** : Elle (manteau sur les épaules).
- **Expression et posture** : Elle le regarde droit dans les yeux, sérieuse une seconde.
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change seulement le visage : elle le regarde droit dans les yeux, sérieuse une seconde.

### `s02.elle~detourne` — Variante

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s02/elle--detourne.webp`
- **Base** : `s02.elle`
- **Cadrage** : Identique à s02.elle (même image, même position).
- **Personnages** : Elle (manteau sur les épaules).
- **Expression et posture** : Elle détourne les yeux vers la vitre, sourire caché.
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change seulement le visage : elle détourne les yeux vers la vitre, sourire caché.

### `s02.elle~cligne` — Variante

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s02/elle--cligne.webp`
- **Base** : `s02.elle`
- **Cadrage** : Identique à s02.elle (même image, même position).
- **Personnages** : Elle (manteau sur les épaules).
- **Expression et posture** : Paupières closes.
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change seulement le visage : paupières closes.

### `s02.tasses` — Objet / sprite

- **Dimensions** : 1200 × 700 px
- **Format** : PNG transparent, objet seul, vu sous l’angle de la scène
- **Fichier** : `art/s02/tasses.webp`
- **Cadrage** : Les deux verres de vin chaud à anse, tranche d’orange, vus de profil, chacun séparable (deux objets côte à côte espacés).
- **Personnages** : Aucun.
- **Animations** : Le joueur les rapproche : tintement, petite lumière.
- **Description pour ChatGPT** : Deux verres de vin chaud à anse avec une tranche d’orange, vus de profil, côte à côte et bien espacés, sur fond transparent.

## s03 — La balustrade — les mains

*jouable* · chapitres 1, 6

**Lieu.** En haut des marches de Montmartre, la nuit ; Paris en contrebas.

**Intention.** Le geste qui deviendra le cœur du jeu : rapprocher. Au chapitre 6, il faudra séparer.

**Interaction.** Glisser sa main vers la sienne : plus on approche, plus le geste résiste, le cœur bat plus vite (son + vibration). Tout près, son index à elle se soulève vers lui. Contact : lumière chaude, la musique s’ouvre. Chapitre 6 : sa main recule à chaque approche (« Je ne peux pas. ») ; le joueur doit éloigner lui-même sa main, et la musique s’éteint avec ce geste.

**Musique.** Ch. 1 : intensité qui monte avec le rapprochement, puis Amour. Ch. 6 : Rupture, dissolution pilotée par la séparation, dernières notes, silence.

### `s03.plaque` — Plaque (décor) · priorité 1 · dans la démo

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s03/plaque.webp`
- **Cadrage** : Gros plan horizontal sur le dessus d’une balustrade de pierre (bande y 1180 → 1450), légère neige sur l’arête ; au-delà, Paris de nuit en contrebas, toits et mille fenêtres, très flou (bokeh), la tour Eiffel minuscule et dorée à droite. Le tiers inférieur : la face de la pierre, dans l’ombre.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Animations** : Bokeh qui respire (généré), neige rare.
- **Déclinaisons** : s03.plaque-froide (chapitre 6).
- **Description pour ChatGPT** : Gros plan sur le dessus d’une balustrade en pierre enneigée en haut de Montmartre, la nuit ; au-delà, Paris en contrebas très flou, bokeh de fenêtres dorées, petite tour Eiffel lumineuse au loin. Sans mains, sans personnages.

### `s03.plaque-froide` — Plaque (décor) · priorité 1

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s03/plaque-froide.webp`
- **Cadrage** : Même cadrage exact.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Description pour ChatGPT** : La même balustrade, même cadrage, une autre nuit : lumière froide bleu-gris, Paris plus sombre et lointain, pluie fine sur la pierre.

### `s03.main-lui` — Calque · priorité 1 · dans la démo

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s03/main-lui.webp`
- **Cadrage** : Sa main droite posée à plat, venant du bord GAUCHE (manche bleu nuit jusqu’au bord du cadre), doigts vers la droite. Le bout de son auriculaire vers x 1250, y 1330.
- **Personnages** : Sa main.
- **Expression et posture** : Doigts détendus, légèrement écartés, hésitants ; la bague argentée visible.
- **Animations** : Translation horizontale pilotée par le doigt du joueur ; légère respiration ; ombre portée générée.
- **Place dans le cadre** : x -60, y 1000, 1500 × 560 px
- **Repères** : bout (1250, 1330)
- **Description pour ChatGPT** : Gros plan : la main droite de l’homme posée à plat sur la pierre, venant du bord gauche (manche de pull bleu nuit), doigts vers la droite, détendus et hésitants, bague argentée.

### `s03.main-elle` — Calque · priorité 1 · dans la démo

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s03/main-elle.webp`
- **Cadrage** : Sa main gauche posée à plat, venant du bord DROIT (manche en maille crème), doigts vers la gauche. Le bout de son index vers x 1850, y 1330 — à la même hauteur que l’auriculaire de lui.
- **Personnages** : Sa main.
- **Expression et posture** : Doigts fins, calmes ; bagues dorées.
- **Animations** : Ch. 1 : s’avance un peu à la fin, puis l’index se soulève (variante). Ch. 6 : recule à chaque approche.
- **Place dans le cadre** : x 1780, y 1010, 1292 × 560 px
- **Repères** : bout (1850, 1330)
- **Description pour ChatGPT** : Gros plan : la main gauche de la femme posée à plat sur la pierre, venant du bord droit (manche de pull crème en grosse maille), doigts vers la gauche, calmes, bagues dorées.

### `s03.main-elle~approche` — Variante · dans la démo

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s03/main-elle--approche.webp`
- **Base** : `s03.main-elle`
- **Cadrage** : Même place.
- **Personnages** : Sa main.
- **Expression et posture** : L’index se soulève et s’avance de quelques millimètres vers lui.
- **Animations** : Fondu quand la main de lui est à 25 % du contact.
- **Description pour ChatGPT** : Même main, même place : l’index se soulève légèrement et s’avance vers la gauche.

### `s03.main-elle~retrait` — Variante

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s03/main-elle--retrait.webp`
- **Base** : `s03.main-elle`
- **Cadrage** : Même place.
- **Personnages** : Sa main.
- **Expression et posture** : Chapitre 6 : les doigts se replient, la main commence à se soulever de la pierre.
- **Animations** : Fondu à chaque tentative de rapprochement au chapitre 6.
- **Description pour ChatGPT** : Même main, même place : les doigts se replient doucement, la main commence à se soulever de la pierre.

## s04 — Les marches du Sacré-Cœur — assis, de dos

*à développer* · chapitres 1, 6

**Lieu.** Les marches au-dessus de Paris, la nuit.

**Intention.** Le même plan ouvre deux scènes : au début, un espace entre eux qui se réduit ; à la fin, un espace qui ne se refermera plus.

**Interaction.** Plan contemplatif (le temps passe) puis transition vers les mains (s03). Ch. 6 : on peut tendre vers elle — elle ne bouge pas.

**Musique.** Ch. 1 : Rencontre. Ch. 6 : Rupture.

### `s04.plaque` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s04/plaque.webp`
- **Cadrage** : Plan large de dos : les marches de pierre, Paris immense en contrebas jusqu’à l’horizon, ciel lavande avec quelques étoiles. Laisser le centre des marches libre.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Déclinaisons** : s04.plaque-froide (ch. 6).
- **Description pour ChatGPT** : Les marches du Sacré-Cœur la nuit vues de dos, Paris immense en contrebas jusqu’à l’horizon, ciel lavande étoilé, lampadaires. Sans personnages.

### `s04.plaque-froide` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s04/plaque-froide.webp`
- **Cadrage** : Même cadrage.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Description pour ChatGPT** : Même vue, même cadrage, nuit plus froide et brumeuse, Paris plus éteint.

### `s04.couple-proches` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s04/couple-proches.webp`
- **Cadrage** : Assis sur une marche au centre, de dos, petits dans l’image, un espace d’une main entre eux.
- **Personnages** : Lui (gauche), elle (droite).
- **Expression et posture** : Elle a la tête levée vers les lumières ; lui la tête tournée vers elle.
- **Animations** : Respiration ; neige.
- **Place dans le cadre** : x 1100, y 1100, 900 × 700 px
- **Description pour ChatGPT** : Les deux de dos, assis sur une marche au centre, petits dans l’image, un espace d’une main entre eux ; elle regarde la ville, lui la regarde, elle.

### `s04.couple-loin` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s04/couple-loin.webp`
- **Cadrage** : Même marche, ch. 6 : assis plus loin l’un de l’autre, ou debout dos à dos.
- **Personnages** : Lui et elle.
- **Expression et posture** : Elle, bras croisés, tête baissée ; lui, mains dans les poches, tête baissée (référence : dos à dos, chacun dans son silence).
- **Place dans le cadre** : x 900, y 1100, 1300 × 700 px
- **Description pour ChatGPT** : Les deux de dos sur la même marche mais séparés par un grand espace ; elle les bras croisés, tête baissée ; lui les mains dans les poches, tête basse.

## s05 — Le métro aérien, la nuit

*à développer* · chapitres 2

**Lieu.** Une rame de la ligne aérienne qui traverse Paris la nuit.

**Intention.** Elle lui dit honnêtement qu’elle n’est pas prête. Il l’écoute. Il décide de continuer à croire.

**Interaction.** Les stations défilent. Ses mots à elle s’écrivent sur la vitre embuée ; le joueur ne peut pas les changer. Maintenir pour garder son regard sur elle. Elle pose sa main sur la sienne une seconde, puis la retire. « Je ne suis pas prête. » Il répond en dessinant un cœur dans la buée — ou n’importe quoi : il dessine.

**Musique.** Rencontre qui se suspend sur un accord ouvert ; premières mesures de l’Attente.

### `s05.plaque` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s05/plaque.webp`
- **Cadrage** : Intérieur de rame, plan moyen face aux sièges : une banquette à deux places sous la fenêtre (personnages absents), barre de maintien, lumière jaune pâle du wagon ; par la fenêtre, une bande noire qui recevra la ville qui défile.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Calques à séparer** : La fenêtre est rendue transparente (détourer le carreau) pour laisser défiler s05.ville.
- **Animations** : Léger tangage du wagon (2 px), lumière qui clignote au passage des stations.
- **Description pour ChatGPT** : Intérieur d’une rame de métro parisien la nuit, presque vide, banquette à deux places sous une grande fenêtre, barres de maintien, lumière jaune pâle ; par la fenêtre, la nuit noire. Sans personnages.

### `s05.ville` — Objet / sprite

- **Dimensions** : 4096 × 900 px
- **Format** : PNG opaque 4096 × 900, RACCORDABLE horizontalement
- **Fichier** : `art/s05/ville.webp`
- **Cadrage** : Bande panoramique de Paris la nuit vue du métro aérien : immeubles, Seine, tour Eiffel lointaine.
- **Animations** : Défile en boucle derrière la fenêtre (vitesse variable aux stations).
- **Description pour ChatGPT** : Bande panoramique horizontale de Paris la nuit vue depuis un métro aérien : immeubles haussmanniens, fenêtres dorées, la Seine, la tour Eiffel au loin, légèrement floue par la vitesse, raccordable à gauche et à droite.

### `s05.couple` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s05/couple.webp`
- **Cadrage** : Assis côte à côte sur la banquette, plan moyen de face.
- **Personnages** : Lui (gauche), elle (droite).
- **Expression et posture** : Elle parle en regardant ses propres mains, sincère et un peu triste ; lui la regarde, il écoute, il espère.
- **Animations** : Respiration (le buste se soulève de 0,6 %, pivot à la taille, cycle 3,5 à 4,5 s), micro-balancement de la tête (±0,5°), clignement des yeux toutes les 3 à 6 s (variante « cligne »). Les deux respirent à des rythmes différents.
- **Place dans le cadre** : x 800, y 600, 1500 × 1448 px
- **Repères** : visage-elle (1700, 760, 260, 300) ; visage-lui (1150, 740, 260, 300) ; mains (1350, 1400, 500, 260)
- **Description pour ChatGPT** : Les deux assis côte à côte sur la banquette, de face ; elle parle doucement en regardant ses mains, sincère, un peu triste ; lui la regarde et écoute.

### `s05.couple~aveu` — Variante

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s05/couple--aveu.webp`
- **Base** : `s05.couple`
- **Cadrage** : Identique à s05.couple (même image, même position).
- **Personnages** : Lui (gauche), elle (droite).
- **Expression et posture** : Elle tourne la tête vers lui, yeux brillants : « Je ne suis pas prête. » Lui : rien ne bouge, seulement ses yeux.
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Repères** : visages (1050, 680, 950, 420)
- **Description pour ChatGPT** : Change seulement les visages : elle tourne la tête vers lui, les yeux brillants ; lui la regarde, immobile.

### `s05.couple~main` — Variante

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s05/couple--main.webp`
- **Base** : `s05.couple`
- **Cadrage** : Identique à s05.couple (même image, même position).
- **Personnages** : Lui (gauche), elle (droite).
- **Expression et posture** : Sa main à elle posée sur la sienne (sélectionner les mains).
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change seulement les mains : sa main à elle se pose sur la main de l’homme.

### `s05.couple~espoir` — Variante

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s05/couple--espoir.webp`
- **Base** : `s05.couple`
- **Cadrage** : Identique à s05.couple (même image, même position).
- **Personnages** : Lui (gauche), elle (droite).
- **Expression et posture** : Il sourit doucement, il a décidé de croire ; elle regarde par la fenêtre.
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change seulement les visages : il sourit doucement ; elle regarde par la fenêtre.

## s06 — L’appartement de lui

*à développer* · chapitres 2, 4, 5, 7, 8

**Lieu.** Une chambre sous les toits : bureau sous la fenêtre, lit, murs couverts de ses dessins et de ses photos.

**Intention.** Le baromètre de l’histoire : le même plan, revisité six fois. Ses passions, ses projets, son sommeil disparaissent pour elle, puis reviennent lentement.

**Interaction.** Ch. 2 : il écrit dans son carnet. Ch. 4 : le joueur prend lui-même les objets de sa vie (carnet de dessin, tirelire, réveil, projet d’exposition…) et les glisse dans des cadeaux, des soirées, des heures pour elle — chaque objet donné disparaît de la pièce. Ch. 5 : attendre un message. Ch. 7 : la pièce vide. Ch. 8 : il range, ouvre la fenêtre, ressort son carnet.

**Musique.** Ch. 2 Attente ; ch. 4 Sacrifices (une couche disparaît à chaque objet donné) ; ch. 5 Attente ; ch. 7 Solitude ; ch. 8 Reconstruction.

### `s06.plaque` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s06/plaque.webp`
- **Cadrage** : Plan large frontal de la chambre, caméra à hauteur de bureau. Fenêtre au centre sur les toits de Paris ; bureau sous la fenêtre ; lit à droite ; murs nus à gauche (les objets sont des calques). C’est la pièce VIDE de ses objets : on y ajoutera tout.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Calques à séparer** : Les objets de sa vie sont des calques séparés (s06.objets.*).
- **Animations** : Neige derrière la fenêtre, lampe qui grésille, lumière des fenêtres d’en face.
- **Déclinaisons** : s06.plaque-tard (3 h du matin, ch. 4–5) ; s06.plaque-froide (ch. 7) ; s06.plaque-matin (ch. 8, fenêtre ouverte, lumière d’hiver dorée).
- **Description pour ChatGPT** : Petite chambre sous les toits à Paris la nuit, plan frontal : fenêtre au centre sur les toits enneigés, bureau en bois sous la fenêtre, lampe de bureau, lit défait à droite, parquet, murs clairs nus. Sans personnage et sans objets personnels.

### `s06.plaque-tard` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s06/plaque-tard.webp`
- **Cadrage** : Même cadrage, 3 h du matin.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Description pour ChatGPT** : La même chambre, même cadrage, à 3 heures du matin : seule la lampe de bureau éclaire, ciel noir, fenêtres d’en face éteintes.

### `s06.plaque-froide` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s06/plaque-froide.webp`
- **Cadrage** : Même cadrage, ch. 7.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Description pour ChatGPT** : La même chambre, même cadrage, en fin d’après-midi grise : lumière froide, pluie sur la vitre, pièce silencieuse.

### `s06.plaque-matin` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s06/plaque-matin.webp`
- **Cadrage** : Même cadrage, ch. 8.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Description pour ChatGPT** : La même chambre, même cadrage, un matin d’hiver : fenêtre ouverte, lumière dorée rasante, air froid visible, toits qui fument.

### `s06.objets.dessins` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s06/objets-dessins.webp`
- **Cadrage** : À sa place dans la chambre, même cadrage que la plaque.
- **Personnages** : Aucun.
- **Animations** : Disparaît (fondu + petite poussière de papier) quand le joueur le « donne » au ch. 4 ; certains reviennent au ch. 8.
- **Place dans le cadre** : x 0, y 0, 3072 × 2048 px
- **Description pour ChatGPT** : Dans la même chambre, même cadrage : ses dessins et esquisses punaisés au mur gauche (une dizaine de feuilles). Détourer l’objet seul.

### `s06.objets.photos` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s06/objets-photos.webp`
- **Cadrage** : À sa place dans la chambre, même cadrage que la plaque.
- **Personnages** : Aucun.
- **Animations** : Disparaît (fondu + petite poussière de papier) quand le joueur le « donne » au ch. 4 ; certains reviennent au ch. 8.
- **Place dans le cadre** : x 0, y 0, 3072 × 2048 px
- **Description pour ChatGPT** : Dans la même chambre, même cadrage : une guirlande de photos instantanées de paysages au-dessus du lit. Détourer l’objet seul.

### `s06.objets.carnet` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s06/objets-carnet.webp`
- **Cadrage** : À sa place dans la chambre, même cadrage que la plaque.
- **Personnages** : Aucun.
- **Animations** : Disparaît (fondu + petite poussière de papier) quand le joueur le « donne » au ch. 4 ; certains reviennent au ch. 8.
- **Place dans le cadre** : x 0, y 0, 3072 × 2048 px
- **Description pour ChatGPT** : Dans la même chambre, même cadrage : son carnet de dessin ouvert et une trousse de crayons de couleur sur le bureau. Détourer l’objet seul.

### `s06.objets.appareil` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s06/objets-appareil.webp`
- **Cadrage** : À sa place dans la chambre, même cadrage que la plaque.
- **Personnages** : Aucun.
- **Animations** : Disparaît (fondu + petite poussière de papier) quand le joueur le « donne » au ch. 4 ; certains reviennent au ch. 8.
- **Place dans le cadre** : x 0, y 0, 3072 × 2048 px
- **Description pour ChatGPT** : Dans la même chambre, même cadrage : un vieil appareil photo argentique de collection sur l’étagère. Détourer l’objet seul.

### `s06.objets.tirelire` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s06/objets-tirelire.webp`
- **Cadrage** : À sa place dans la chambre, même cadrage que la plaque.
- **Personnages** : Aucun.
- **Animations** : Disparaît (fondu + petite poussière de papier) quand le joueur le « donne » au ch. 4 ; certains reviennent au ch. 8.
- **Place dans le cadre** : x 0, y 0, 3072 × 2048 px
- **Description pour ChatGPT** : Dans la même chambre, même cadrage : une tirelire en verre pleine (billets roulés, pièces) sur le bureau. Détourer l’objet seul.

### `s06.objets.reveil` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s06/objets-reveil.webp`
- **Cadrage** : À sa place dans la chambre, même cadrage que la plaque.
- **Personnages** : Aucun.
- **Animations** : Disparaît (fondu + petite poussière de papier) quand le joueur le « donne » au ch. 4 ; certains reviennent au ch. 8.
- **Place dans le cadre** : x 0, y 0, 3072 × 2048 px
- **Description pour ChatGPT** : Dans la même chambre, même cadrage : un réveil rond à l’ancienne sur la table de nuit. Détourer l’objet seul.

### `s06.objets.projet` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s06/objets-projet.webp`
- **Cadrage** : À sa place dans la chambre, même cadrage que la plaque.
- **Personnages** : Aucun.
- **Animations** : Disparaît (fondu + petite poussière de papier) quand le joueur le « donne » au ch. 4 ; certains reviennent au ch. 8.
- **Place dans le cadre** : x 0, y 0, 3072 × 2048 px
- **Description pour ChatGPT** : Dans la même chambre, même cadrage : une affiche de son projet : « exposition de dessins », esquisse encadrée, posée contre le mur. Détourer l’objet seul.

### `s06.objets.plante` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s06/objets-plante.webp`
- **Cadrage** : À sa place dans la chambre, même cadrage que la plaque.
- **Personnages** : Aucun.
- **Animations** : Disparaît (fondu + petite poussière de papier) quand le joueur le « donne » au ch. 4 ; certains reviennent au ch. 8.
- **Place dans le cadre** : x 0, y 0, 3072 × 2048 px
- **Description pour ChatGPT** : Dans la même chambre, même cadrage : une plante verte en pot sur le rebord de fenêtre. Détourer l’objet seul.

### `s06.objets.guitare` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s06/objets-guitare.webp`
- **Cadrage** : À sa place dans la chambre, même cadrage que la plaque.
- **Personnages** : Aucun.
- **Animations** : Disparaît (fondu + petite poussière de papier) quand le joueur le « donne » au ch. 4 ; certains reviennent au ch. 8.
- **Place dans le cadre** : x 0, y 0, 3072 × 2048 px
- **Description pour ChatGPT** : Dans la même chambre, même cadrage : une guitare sèche contre le lit. Détourer l’objet seul.

### `s06.objets.calendrier` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s06/objets-calendrier.webp`
- **Cadrage** : À sa place dans la chambre, même cadrage que la plaque.
- **Personnages** : Aucun.
- **Animations** : Disparaît (fondu + petite poussière de papier) quand le joueur le « donne » au ch. 4 ; certains reviennent au ch. 8.
- **Place dans le cadre** : x 0, y 0, 3072 × 2048 px
- **Description pour ChatGPT** : Dans la même chambre, même cadrage : un calendrier mural de décembre, cases presque vides. Détourer l’objet seul.

### `s06.objets.plante-fanee` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s06/objets-plante-fanee.webp`
- **Cadrage** : Même place que la plante.
- **Personnages** : Aucun.
- **Place dans le cadre** : x 0, y 0, 3072 × 2048 px
- **Description pour ChatGPT** : La même plante, fanée, feuilles tombées.

### `s06.objets.boite` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s06/objets-boite.webp`
- **Cadrage** : Sur le lit, ch. 8.
- **Personnages** : Aucun.
- **Animations** : Ch. 8 : il y range les photos d’elle — sans les jeter.
- **Place dans le cadre** : x 0, y 0, 3072 × 2048 px
- **Description pour ChatGPT** : Une boîte à chaussures ouverte remplie de photos instantanées, sur le lit.

### `s06.lui-ecrit` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s06/lui-ecrit.webp`
- **Cadrage** : Assis au bureau, de dos/trois-quarts, sous la fenêtre.
- **Personnages** : Lui (t-shirt gris, sweat).
- **Expression et posture** : Il écrit dans son carnet, penché, la lampe sur sa nuque.
- **Animations** : Respiration (le buste se soulève de 0,6 %, pivot à la taille, cycle 3,5 à 4,5 s), micro-balancement de la tête (±0,5°), clignement des yeux toutes les 3 à 6 s (variante « cligne »). Le crayon bouge (variante de la main).
- **Place dans le cadre** : x 1100, y 700, 900 × 1348 px
- **Description pour ChatGPT** : Lui assis au bureau sous la fenêtre, de dos et trois-quarts, en t-shirt gris, penché sur un carnet, il écrit.

### `s06.lui-epuise` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s06/lui-epuise.webp`
- **Cadrage** : Même place, 3 h du matin (ch. 4).
- **Personnages** : Lui.
- **Expression et posture** : Épuisé, cernes, il colle des photos dans un album fait main pour elle ; tasses vides autour.
- **Place dans le cadre** : x 1100, y 700, 900 × 1348 px
- **Description pour ChatGPT** : Même homme au bureau à 3 h du matin, épuisé, cernes, il colle des photos dans un album fait main ; tasses vides autour.

### `s06.lui-telephone` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s06/lui-telephone.webp`
- **Cadrage** : Allongé sur le lit, ch. 5.
- **Personnages** : Lui.
- **Expression et posture** : Allongé sur le dos, le téléphone au-dessus du visage, la lumière bleue de l’écran sur ses yeux ; attente.
- **Place dans le cadre** : x 1700, y 1000, 1300 × 800 px
- **Description pour ChatGPT** : Même homme allongé sur le lit, le téléphone au-dessus du visage, éclairé par l’écran, il attend un message.

### `s06.lui-sol` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s06/lui-sol.webp`
- **Cadrage** : Assis par terre contre le lit, ch. 7.
- **Personnages** : Lui.
- **Expression et posture** : Assis par terre, genoux repliés, l’album fermé sur les genoux, regard dans le vide.
- **Place dans le cadre** : x 1500, y 1000, 1100 × 1048 px
- **Description pour ChatGPT** : Même homme assis par terre contre le lit, genoux repliés, un album photo fermé sur les genoux, le regard dans le vide.

### `s06.lui-fenetre` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s06/lui-fenetre.webp`
- **Cadrage** : Debout devant la fenêtre ouverte, ch. 8.
- **Personnages** : Lui.
- **Expression et posture** : Debout, de dos, il ouvre la fenêtre ; les épaules se relâchent ; il respire.
- **Place dans le cadre** : x 1150, y 450, 800 × 1598 px
- **Description pour ChatGPT** : Même homme debout de dos devant la fenêtre qu’il ouvre, lumière du matin, épaules qui se relâchent.

## s07 — Le carnet

*à développer* · chapitres 2, 7, 8

**Lieu.** Gros plan sur son carnet de dessin ouvert.

**Intention.** Ch. 2 : il écrit « Ce n’est pas grave. J’attendrai. » Ch. 7 : toutes les pages des moments qu’il rêvait encore de vivre avec elle — puis les dernières pages, blanches. Ch. 8 : une page blanche qu’on remplit enfin pour soi.

**Interaction.** Tourner les pages (glisser). Écrire/dessiner au doigt. Sur chaque croquis rêvé, maintenir fait apparaître un instant ses couleurs à elle.

**Musique.** Ch. 7 : Solitude ; un écho du thème amoureux sur certains croquis.

### `s07.plaque` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s07/plaque.webp`
- **Cadrage** : Vue de dessus, double page de carnet ouverte remplissant presque tout le cadre, sur un bureau en bois ; reliure au centre (x 1536). Pages crème vierges.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Calques à séparer** : s07.page (une page isolée, pour l’animation de page qui tourne) ; s07.main-crayon.
- **Animations** : Page qui tourne (déformation générée), ombre de la main.
- **Description pour ChatGPT** : Vue de dessus d’un carnet de dessin ouvert sur une table en bois, double page crème vierge, reliure au centre, crayon posé à côté, lumière de lampe chaude.

### `s07.page` — Objet / sprite

- **Dimensions** : 1400 × 1900 px
- **Format** : PNG transparent, une page seule vue de dessus
- **Fichier** : `art/s07/page.webp`
- **Cadrage** : Une seule page crème, légèrement gondolée.
- **Description pour ChatGPT** : Une seule page de carnet crème vue de dessus, légèrement gondolée, sur fond transparent.

### `s07.main-crayon` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s07/main-crayon.webp`
- **Cadrage** : Sa main droite qui tient un crayon, entrant par le bas droit.
- **Personnages** : Sa main (manche de sweat gris).
- **Expression et posture** : Main détendue, crayon de couleur en main.
- **Animations** : Suit le doigt du joueur quand il écrit ou dessine.
- **Place dans le cadre** : x 1800, y 1100, 1272 × 948 px
- **Description pour ChatGPT** : Vue de dessus : la main droite de l’homme tenant un crayon de couleur, entrant par le bas droit, sur fond transparent.

### `s07.reve-01` — Croquis du carnet

- **Dimensions** : 1300 × 1700 px
- **Format** : PNG transparent (le trait et le lavis seuls, sans le papier)
- **Fichier** : `art/s07/reve-01.webp`
- **Cadrage** : Croquis au crayon graphite, presque sans couleur, dessiné sur une page de carnet (cadre vertical).
- **Personnages** : Lui et elle, comme il les rêve.
- **Expression et posture** : Heureux, simples, quotidiens.
- **Animations** : Apparaît comme s’il se dessinait (révélation progressive) ; maintenir fait monter ses couleurs puis elles repartent.
- **Déclinaisons** : Une version « en couleurs » facultative (même croquis, lavis plus franc) pour le moment où les couleurs reviennent.
- **Description pour ChatGPT** : Croquis rapide au crayon graphite, quelques touches d’aquarelle très pâles, sur fond transparent, style carnet de dessin : Noël chez ses parents à elle, lui à table avec la famille, tout le monde rit.

### `s07.reve-02` — Croquis du carnet

- **Dimensions** : 1300 × 1700 px
- **Format** : PNG transparent (le trait et le lavis seuls, sans le papier)
- **Fichier** : `art/s07/reve-02.webp`
- **Cadrage** : Croquis au crayon graphite, presque sans couleur, dessiné sur une page de carnet (cadre vertical).
- **Personnages** : Lui et elle, comme il les rêve.
- **Expression et posture** : Heureux, simples, quotidiens.
- **Animations** : Apparaît comme s’il se dessinait (révélation progressive) ; maintenir fait monter ses couleurs puis elles repartent.
- **Déclinaisons** : Une version « en couleurs » facultative (même croquis, lavis plus franc) pour le moment où les couleurs reviennent.
- **Description pour ChatGPT** : Croquis rapide au crayon graphite, quelques touches d’aquarelle très pâles, sur fond transparent, style carnet de dessin : tous les deux à la mer en hiver, emmitouflés, elle court devant.

### `s07.reve-03` — Croquis du carnet

- **Dimensions** : 1300 × 1700 px
- **Format** : PNG transparent (le trait et le lavis seuls, sans le papier)
- **Fichier** : `art/s07/reve-03.webp`
- **Cadrage** : Croquis au crayon graphite, presque sans couleur, dessiné sur une page de carnet (cadre vertical).
- **Personnages** : Lui et elle, comme il les rêve.
- **Expression et posture** : Heureux, simples, quotidiens.
- **Animations** : Apparaît comme s’il se dessinait (révélation progressive) ; maintenir fait monter ses couleurs puis elles repartent.
- **Déclinaisons** : Une version « en couleurs » facultative (même croquis, lavis plus franc) pour le moment où les couleurs reviennent.
- **Description pour ChatGPT** : Croquis rapide au crayon graphite, quelques touches d’aquarelle très pâles, sur fond transparent, style carnet de dessin : une boîte aux lettres avec leurs deux noms.

### `s07.reve-04` — Croquis du carnet

- **Dimensions** : 1300 × 1700 px
- **Format** : PNG transparent (le trait et le lavis seuls, sans le papier)
- **Fichier** : `art/s07/reve-04.webp`
- **Cadrage** : Croquis au crayon graphite, presque sans couleur, dessiné sur une page de carnet (cadre vertical).
- **Personnages** : Lui et elle, comme il les rêve.
- **Expression et posture** : Heureux, simples, quotidiens.
- **Animations** : Apparaît comme s’il se dessinait (révélation progressive) ; maintenir fait monter ses couleurs puis elles repartent.
- **Déclinaisons** : Une version « en couleurs » facultative (même croquis, lavis plus franc) pour le moment où les couleurs reviennent.
- **Description pour ChatGPT** : Croquis rapide au crayon graphite, quelques touches d’aquarelle très pâles, sur fond transparent, style carnet de dessin : le premier matin de l’année, petit-déjeuner au lit, elle en pyjama, cheveux en bataille.

### `s07.reve-05` — Croquis du carnet

- **Dimensions** : 1300 × 1700 px
- **Format** : PNG transparent (le trait et le lavis seuls, sans le papier)
- **Fichier** : `art/s07/reve-05.webp`
- **Cadrage** : Croquis au crayon graphite, presque sans couleur, dessiné sur une page de carnet (cadre vertical).
- **Personnages** : Lui et elle, comme il les rêve.
- **Expression et posture** : Heureux, simples, quotidiens.
- **Animations** : Apparaît comme s’il se dessinait (révélation progressive) ; maintenir fait monter ses couleurs puis elles repartent.
- **Déclinaisons** : Une version « en couleurs » facultative (même croquis, lavis plus franc) pour le moment où les couleurs reviennent.
- **Description pour ChatGPT** : Croquis rapide au crayon graphite, quelques touches d’aquarelle très pâles, sur fond transparent, style carnet de dessin : elle et lui qui apprennent à cuisiner le plat de sa grand-mère.

### `s07.reve-06` — Croquis du carnet

- **Dimensions** : 1300 × 1700 px
- **Format** : PNG transparent (le trait et le lavis seuls, sans le papier)
- **Fichier** : `art/s07/reve-06.webp`
- **Cadrage** : Croquis au crayon graphite, presque sans couleur, dessiné sur une page de carnet (cadre vertical).
- **Personnages** : Lui et elle, comme il les rêve.
- **Expression et posture** : Heureux, simples, quotidiens.
- **Animations** : Apparaît comme s’il se dessinait (révélation progressive) ; maintenir fait monter ses couleurs puis elles repartent.
- **Déclinaisons** : Une version « en couleurs » facultative (même croquis, lavis plus franc) pour le moment où les couleurs reviennent.
- **Description pour ChatGPT** : Croquis rapide au crayon graphite, quelques touches d’aquarelle très pâles, sur fond transparent, style carnet de dessin : son exposition de dessins à lui, elle au premier rang, fière.

### `s07.reve-07` — Croquis du carnet

- **Dimensions** : 1300 × 1700 px
- **Format** : PNG transparent (le trait et le lavis seuls, sans le papier)
- **Fichier** : `art/s07/reve-07.webp`
- **Cadrage** : Croquis au crayon graphite, presque sans couleur, dessiné sur une page de carnet (cadre vertical).
- **Personnages** : Lui et elle, comme il les rêve.
- **Expression et posture** : Heureux, simples, quotidiens.
- **Animations** : Apparaît comme s’il se dessinait (révélation progressive) ; maintenir fait monter ses couleurs puis elles repartent.
- **Déclinaisons** : Une version « en couleurs » facultative (même croquis, lavis plus franc) pour le moment où les couleurs reviennent.
- **Description pour ChatGPT** : Croquis rapide au crayon graphite, quelques touches d’aquarelle très pâles, sur fond transparent, style carnet de dessin : un petit chien qui dort entre eux sur le canapé.

### `s07.reve-08` — Croquis du carnet

- **Dimensions** : 1300 × 1700 px
- **Format** : PNG transparent (le trait et le lavis seuls, sans le papier)
- **Fichier** : `art/s07/reve-08.webp`
- **Cadrage** : Croquis au crayon graphite, presque sans couleur, dessiné sur une page de carnet (cadre vertical).
- **Personnages** : Lui et elle, comme il les rêve.
- **Expression et posture** : Heureux, simples, quotidiens.
- **Animations** : Apparaît comme s’il se dessinait (révélation progressive) ; maintenir fait monter ses couleurs puis elles repartent.
- **Déclinaisons** : Une version « en couleurs » facultative (même croquis, lavis plus franc) pour le moment où les couleurs reviennent.
- **Description pour ChatGPT** : Croquis rapide au crayon graphite, quelques touches d’aquarelle très pâles, sur fond transparent, style carnet de dessin : deux vieux sur un banc à Montmartre, main dans la main.

## s08 — La salle de billard

*à développer* · chapitres 3, 7

**Lieu.** Une vieille salle de billard chaleureuse, lampe verte, ardoise des scores, sapin, fenêtre sur Paris.

**Intention.** Elle joue, elle rit ; lui ne regarde pas la table, il la regarde, elle.

**Interaction.** Viser et tirer (tirer en arrière, relâcher). Quand elle réussit, elle se retourne vers lui ; s’il prend l’appareil posé sur la table, il la photographie au lieu de jouer. Ch. 7 : même plan, lui seul accoudé, la table vide.

**Musique.** Amour, plus rythmé (arpèges) ; un éclat de violons à chaque beau coup.

### `s08.plaque` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s08/plaque.webp`
- **Cadrage** : Plan moyen : la table de billard en diagonale au premier plan bas, la lampe verte au-dessus, au fond le bar, l’ardoise « Billard » à la craie (sans texte lisible), un sapin décoré, une fenêtre avec la tour Eiffel au loin.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Calques à séparer** : s08.boules (feuille de sprites), s08.queue.
- **Animations** : Lumière de la lampe qui se balance à peine, flammes des bougies.
- **Déclinaisons** : s08.plaque-froide (ch. 7 : salle presque vide, chaises retournées).
- **Description pour ChatGPT** : Salle de billard parisienne chaleureuse la nuit, table au tapis vert en diagonale au premier plan, lampe verte suspendue, bar en bois au fond, sapin décoré, fenêtre sur la tour Eiffel lointaine, bougies. Sans personnages et sans boules.

### `s08.plaque-froide` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s08/plaque-froide.webp`
- **Cadrage** : Même cadrage.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Description pour ChatGPT** : Même salle, même cadrage, en fin de soirée : presque vide, quelques chaises retournées, lumière plus froide.

### `s08.boules` — Objet / sprite

- **Dimensions** : 2048 × 256 px
- **Format** : PNG transparent, 8 boules de 256 × 256 alignées
- **Fichier** : `art/s08/boules.webp`
- **Cadrage** : Huit boules vues de trois-quarts dessus, peintes : blanche, jaune, rouge, violette, verte, orange, bordeaux, noire.
- **Animations** : Physique du jeu (code).
- **Description pour ChatGPT** : Huit boules de billard peintes à la gouache vues de trois-quarts dessus, alignées sur fond transparent, reflets doux.

### `s08.queue` — Objet / sprite

- **Dimensions** : 2400 × 200 px
- **Format** : PNG transparent, objet seul, vu sous l’angle de la scène
- **Fichier** : `art/s08/queue.webp`
- **Cadrage** : La queue de billard seule, horizontale.
- **Personnages** : Aucun.
- **Description pour ChatGPT** : Une queue de billard en bois clair, horizontale, sur fond transparent.

### `s08.elle-vise` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s08/elle-vise.webp`
- **Cadrage** : Penchée sur la table, à gauche, la queue en main, de trois-quarts face caméra.
- **Personnages** : Elle (pull crème, cheveux dans le dos).
- **Expression et posture** : Concentrée et taquine, un sourire en coin, langue un peu sortie.
- **Animations** : Respiration (le buste se soulève de 0,6 %, pivot à la taille, cycle 3,5 à 4,5 s), micro-balancement de la tête (±0,5°), clignement des yeux toutes les 3 à 6 s (variante « cligne »).
- **Place dans le cadre** : x 400, y 500, 1400 × 1300 px
- **Repères** : visage (900, 700, 260, 300)
- **Description pour ChatGPT** : Elle, penchée sur la table de billard pour viser, de trois-quarts face à nous, concentrée et taquine, sourire en coin.

### `s08.elle-vise~rit` — Variante

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s08/elle-vise--rit.webp`
- **Base** : `s08.elle-vise`
- **Cadrage** : Identique à s08.elle-vise (même image, même position).
- **Personnages** : Elle (pull crème, cheveux dans le dos).
- **Expression et posture** : Elle a réussi : elle rit, la tête rejetée en arrière.
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change seulement le visage : elle rit, tête rejetée en arrière.

### `s08.elle-vise~regarde` — Variante

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s08/elle-vise--regarde.webp`
- **Base** : `s08.elle-vise`
- **Cadrage** : Identique à s08.elle-vise (même image, même position).
- **Personnages** : Elle (pull crème, cheveux dans le dos).
- **Expression et posture** : Elle lève les yeux vers lui, défiante et complice.
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change seulement le visage : elle lève les yeux vers lui, complice.

### `s08.lui-accoude` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s08/lui-accoude.webp`
- **Cadrage** : Accoudé à la table à droite, menton dans la main.
- **Personnages** : Lui.
- **Expression et posture** : Il la regarde jouer, admiratif, attendri, menton dans la main.
- **Animations** : Respiration (le buste se soulève de 0,6 %, pivot à la taille, cycle 3,5 à 4,5 s), micro-balancement de la tête (±0,5°), clignement des yeux toutes les 3 à 6 s (variante « cligne »).
- **Déclinaisons** : s08.lui-seul (ch. 7 : même pose, il regarde la table vide).
- **Place dans le cadre** : x 1900, y 450, 1000 × 1200 px
- **Repères** : visage (2250, 620, 260, 300)
- **Description pour ChatGPT** : Lui accoudé à la table de billard à droite, le menton dans la main, il la regarde jouer, admiratif et attendri.

### `s08.lui-seul` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s08/lui-seul.webp`
- **Cadrage** : Même pose, ch. 7.
- **Personnages** : Lui.
- **Expression et posture** : Le regard posé sur la place vide.
- **Place dans le cadre** : x 1900, y 450, 1000 × 1200 px
- **Description pour ChatGPT** : Même homme, même pose, seul, il regarde la place vide de l’autre côté de la table.

## s09 — Les marches du Sacré-Cœur — les photos

*à développer* · chapitres 3, 7

**Lieu.** Devant la basilique, au soleil couchant d’hiver.

**Intention.** Une vraie séance photo : le joueur cadre, elle pose, elle s’amuse. L’album se remplit d’elle.

**Interaction.** Viseur : trois poses successives, chacune déclenchée quand on la cadre bien. Ch. 7 : même plan, les marches avec d’autres couples.

**Musique.** Amour, A′ ; motif à chaque déclenchement.

### `s09.plaque` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s09/plaque.webp`
- **Cadrage** : Contre-plongée douce sur les marches et la basilique au soleil couchant, ciel rose-lavande, artistes et chevalets au bord.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Déclinaisons** : s09.plaque-froide (ch. 7).
- **Description pour ChatGPT** : Les marches du Sacré-Cœur au coucher du soleil en hiver, contre-plongée douce, ciel rose et lavande, quelques artistes avec chevalets sur le côté, lumière dorée. Sans les personnages principaux.

### `s09.plaque-froide` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s09/plaque-froide.webp`
- **Cadrage** : Même cadrage.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Description pour ChatGPT** : Même vue, même cadrage, ciel gris, d’autres couples sur les marches qui rient.

### `s09.elle-assise` — Calque

- **Dimensions** : 3072 × 2048 px — zoomable (vu dans le viseur) : fournir aussi en ×2, 6144 × 4096
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s09/elle-assise.webp`
- **Cadrage** : Plan moyen, centre-droit, zoomable.
- **Personnages** : Elle.
- **Expression et posture** : Assise sur une marche, genoux serrés, elle rit en se cachant à moitié derrière son écharpe.
- **Animations** : Respiration (le buste se soulève de 0,6 %, pivot à la taille, cycle 3,5 à 4,5 s), micro-balancement de la tête (±0,5°), clignement des yeux toutes les 3 à 6 s (variante « cligne »).
- **Place dans le cadre** : x 1500, y 500, 1100 × 1548 px
- **Repères** : visage (1900, 700, 280, 320)
- **Description pour ChatGPT** : Elle, sur les marches, assise sur une marche, genoux serrés, elle rit en se cachant à moitié derrière son écharpe.

### `s09.elle-tourne` — Calque

- **Dimensions** : 3072 × 2048 px — zoomable (vu dans le viseur) : fournir aussi en ×2, 6144 × 4096
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s09/elle-tourne.webp`
- **Cadrage** : Plan moyen, centre-droit, zoomable.
- **Personnages** : Elle.
- **Expression et posture** : Elle tourne sur elle-même, l’écharpe et les cheveux qui volent.
- **Animations** : Respiration (le buste se soulève de 0,6 %, pivot à la taille, cycle 3,5 à 4,5 s), micro-balancement de la tête (±0,5°), clignement des yeux toutes les 3 à 6 s (variante « cligne »).
- **Place dans le cadre** : x 1500, y 500, 1100 × 1548 px
- **Repères** : visage (1900, 700, 280, 320)
- **Description pour ChatGPT** : Elle, sur les marches, elle tourne sur elle-même, l’écharpe et les cheveux qui volent.

### `s09.elle-epaule` — Calque

- **Dimensions** : 3072 × 2048 px — zoomable (vu dans le viseur) : fournir aussi en ×2, 6144 × 4096
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s09/elle-epaule.webp`
- **Cadrage** : Plan moyen, centre-droit, zoomable.
- **Personnages** : Elle.
- **Expression et posture** : Elle regarde par-dessus son épaule, le menton levé, un regard qui le défie gentiment.
- **Animations** : Respiration (le buste se soulève de 0,6 %, pivot à la taille, cycle 3,5 à 4,5 s), micro-balancement de la tête (±0,5°), clignement des yeux toutes les 3 à 6 s (variante « cligne »).
- **Place dans le cadre** : x 1500, y 500, 1100 × 1548 px
- **Repères** : visage (1900, 700, 280, 320)
- **Description pour ChatGPT** : Elle, sur les marches, elle regarde par-dessus son épaule, le menton levé, un regard qui le défie gentiment.

## s10 — La vitrine de Noël — choisir une surprise

*à développer* · chapitres 3, 4

**Lieu.** Une petite boutique de cadeaux, la nuit, vitrine illuminée.

**Intention.** Choisir une petite surprise. Au ch. 4, la vitrine a changé : un bijou, trop cher pour lui. Il le prend quand même.

**Interaction.** Toucher un objet le fait briller ; le reflet de lui dans la vitre hésite. Aucun prix affiché : seulement l’hésitation, et la tirelire de sa chambre qui se vide.

**Musique.** Amour (ch. 3) ; Sacrifices (ch. 4).

### `s10.plaque` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s10/plaque.webp`
- **Cadrage** : Vitrine de face, plan rapproché : étagères en bois, petites lumières, neige peinte sur le verre ; espaces vides pour les objets.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Description pour ChatGPT** : Vitrine d’une petite boutique de cadeaux parisienne la nuit, vue de face, étagères en bois vides, petites lumières, neige artificielle sur le bord du verre, reflets de la rue. Sans objets sur les étagères, sans texte.

### `s10.boule` — Objet / sprite

- **Dimensions** : 700 × 700 px
- **Format** : PNG transparent, objet seul, vu sous l’angle de la scène
- **Fichier** : `art/s10/boule.webp`
- **Cadrage** : Une boule à neige avec un tout petit Paris, vu de face.
- **Personnages** : Aucun.
- **Animations** : Brille au toucher, monte vers le joueur quand il est choisi.
- **Description pour ChatGPT** : Une boule à neige avec un tout petit Paris, peint à la gouache, vu de face, sur fond transparent.

### `s10.echarpe` — Objet / sprite

- **Dimensions** : 700 × 700 px
- **Format** : PNG transparent, objet seul, vu sous l’angle de la scène
- **Fichier** : `art/s10/echarpe.webp`
- **Cadrage** : Une écharpe rouge pliée, vu de face.
- **Personnages** : Aucun.
- **Animations** : Brille au toucher, monte vers le joueur quand il est choisi.
- **Description pour ChatGPT** : Une écharpe rouge pliée, peint à la gouache, vu de face, sur fond transparent.

### `s10.livre` — Objet / sprite

- **Dimensions** : 700 × 700 px
- **Format** : PNG transparent, objet seul, vu sous l’angle de la scène
- **Fichier** : `art/s10/livre.webp`
- **Cadrage** : Un vieux recueil de poèmes à couverture de toile, vu de face.
- **Personnages** : Aucun.
- **Animations** : Brille au toucher, monte vers le joueur quand il est choisi.
- **Description pour ChatGPT** : Un vieux recueil de poèmes à couverture de toile, peint à la gouache, vu de face, sur fond transparent.

### `s10.carte` — Objet / sprite

- **Dimensions** : 700 × 700 px
- **Format** : PNG transparent, objet seul, vu sous l’angle de la scène
- **Fichier** : `art/s10/carte.webp`
- **Cadrage** : Une carte postale ancienne de Montmartre, vu de face.
- **Personnages** : Aucun.
- **Animations** : Brille au toucher, monte vers le joueur quand il est choisi.
- **Description pour ChatGPT** : Une carte postale ancienne de Montmartre, peint à la gouache, vu de face, sur fond transparent.

### `s10.bijou` — Objet / sprite

- **Dimensions** : 700 × 700 px
- **Format** : PNG transparent, objet seul, vu sous l’angle de la scène
- **Fichier** : `art/s10/bijou.webp`
- **Cadrage** : Un fin bracelet doré dans un écrin (ch. 4), vu de face.
- **Personnages** : Aucun.
- **Animations** : Brille au toucher, monte vers le joueur quand il est choisi.
- **Description pour ChatGPT** : Un fin bracelet doré dans un écrin (ch. 4), peint à la gouache, vu de face, sur fond transparent.

### `s10.reflet` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s10/reflet.webp`
- **Cadrage** : Son reflet à lui dans la vitre, semi-transparent, côté gauche.
- **Personnages** : Lui (reflet).
- **Expression et posture** : Hésitant, une main levée vers le verre.
- **Animations** : Mode « écran », opacité 30–45 %.
- **Place dans le cadre** : x 200, y 300, 1000 × 1700 px
- **Description pour ChatGPT** : Le reflet d’un homme dans une vitrine, semi-transparent et bleuté, une main levée vers le verre, hésitant.

## s11 — Emballer le cadeau

*à développer* · chapitres 3

**Lieu.** Gros plan sur sa table, vue de dessus.

**Intention.** Le soin qu’il met dans chaque geste.

**Interaction.** Plier le papier (glisser d’un bord vers le centre, quatre fois), nouer le ruban (dessiner une boucle), poser une étiquette où le joueur écrit un mot.

**Musique.** Amour, piano seul, très doux.

### `s11.plaque` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s11/plaque.webp`
- **Cadrage** : Vue de dessus : table en bois, rouleau de papier kraft, ciseaux, bobine de ruban, bougie, branches de sapin.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Description pour ChatGPT** : Vue de dessus d’une table en bois avec rouleau de papier kraft, ciseaux, bobine de ruban rouge, bougie, branches de sapin, lumière chaude. Rien au centre.

### `s11.etape-1` — Objet / sprite

- **Dimensions** : 1600 × 1400 px
- **Format** : PNG transparent, objet seul, vu sous l’angle de la scène
- **Fichier** : `art/s11/etape-1.webp`
- **Cadrage** : Étape 1 : l’objet posé au centre du papier kraft déplié, vue de dessus.
- **Personnages** : Aucun.
- **Animations** : Fondu d’une étape à l’autre au rythme des gestes.
- **Description pour ChatGPT** : Vue de dessus, sur fond transparent : l’objet posé au centre du papier kraft déplié.

### `s11.etape-2` — Objet / sprite

- **Dimensions** : 1600 × 1400 px
- **Format** : PNG transparent, objet seul, vu sous l’angle de la scène
- **Fichier** : `art/s11/etape-2.webp`
- **Cadrage** : Étape 2 : le papier replié sur deux côtés, vue de dessus.
- **Personnages** : Aucun.
- **Animations** : Fondu d’une étape à l’autre au rythme des gestes.
- **Description pour ChatGPT** : Vue de dessus, sur fond transparent : le papier replié sur deux côtés.

### `s11.etape-3` — Objet / sprite

- **Dimensions** : 1600 × 1400 px
- **Format** : PNG transparent, objet seul, vu sous l’angle de la scène
- **Fichier** : `art/s11/etape-3.webp`
- **Cadrage** : Étape 3 : le paquet fermé, vue de dessus.
- **Personnages** : Aucun.
- **Animations** : Fondu d’une étape à l’autre au rythme des gestes.
- **Description pour ChatGPT** : Vue de dessus, sur fond transparent : le paquet fermé.

### `s11.etape-4` — Objet / sprite

- **Dimensions** : 1600 × 1400 px
- **Format** : PNG transparent, objet seul, vu sous l’angle de la scène
- **Fichier** : `art/s11/etape-4.webp`
- **Cadrage** : Étape 4 : le paquet avec un ruban rouge noué en boucle, vue de dessus.
- **Personnages** : Aucun.
- **Animations** : Fondu d’une étape à l’autre au rythme des gestes.
- **Description pour ChatGPT** : Vue de dessus, sur fond transparent : le paquet avec un ruban rouge noué en boucle.

### `s11.mains` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s11/mains.webp`
- **Cadrage** : Ses deux mains entrant par le bas, vue de dessus.
- **Personnages** : Ses mains.
- **Expression et posture** : Attentives, délicates.
- **Place dans le cadre** : x 600, y 1100, 1800 × 948 px
- **Description pour ChatGPT** : Vue de dessus, les deux mains d’un homme qui plient du papier cadeau, sur fond transparent.

## s12 — La tour Eiffel scintille

*jouable* · chapitres 3, 7

**Lieu.** Le quai d’en face, la nuit ; la tour au-delà de la Seine.

**Intention.** Elle regarde la tour scintiller. Lui la photographie. Au chapitre 7, il revient seul : même cadrage ; pour la première fois, il photographie Paris.

**Interaction.** Viseur : au ch. 3, le cadre revient toujours vers son visage à elle (s’éloigner d’elle résiste). Au ch. 7, rien ne retient le cadre ; viser l’endroit où elle se tenait fait revenir son souvenir et les couleurs, un instant ; on ne peut déclencher que sur la tour.

**Musique.** Ch. 3 : Amour, intensité selon la mise au point. Ch. 7 : Solitude ; écho du thème amoureux au souvenir.

### `s12.plaque` — Plaque (décor) · priorité 1 · dans la démo

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s12/plaque.webp`
- **Cadrage** : Plan large depuis le quai : la tour Eiffel dorée à gauche du centre (sommet vers x 1170, y 120 ; base cachée derrière la rive, y 1250), la Seine avec ses reflets, la rive d’en face, garde-corps en fer forgé, réverbère et arbre à guirlandes à droite, chalets d’un marché de Noël au loin à droite, pavés du quai au premier plan. Laisser libre le premier plan gauche (lui) et le milieu droit (elle).
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Animations** : Scintillement de la tour toutes les 15 s pendant 5 s (généré sur la zone « tour »), reflets dans la Seine qui ondulent, guirlandes, passants.
- **Déclinaisons** : s12.plaque-froide (ch. 7).
- **Repères** : tour (1140, 40, 380, 800)
- **Description pour ChatGPT** : Quai de Seine la nuit avant Noël, la tour Eiffel illuminée en or sur l’autre rive à gauche, reflets dorés dans l’eau, garde-corps en fer forgé, réverbère et arbre nu à guirlandes à droite, chalets lumineux d’un petit marché de Noël au loin, pavés du quai. Sans personnages principaux.

### `s12.plaque-froide` — Plaque (décor) · priorité 1 · dans la démo

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s12/plaque-froide.webp`
- **Cadrage** : Même cadrage exact.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Repères** : tour (1140, 40, 380, 800)
- **Description pour ChatGPT** : Le même quai, même cadrage exact, une autre nuit : pluie fine, lumière froide bleu-gris, marché de Noël fermé, quelques couples sous des parapluies. La tour brille toujours.

### `s12.lui` — Calque · priorité 1 · dans la démo

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s12/lui.webp`
- **Cadrage** : Même pose et même place que s01.lui (de dos, appareil levé, écran visible vers x 930, y 980), éclairé par la tour.
- **Personnages** : Lui.
- **Expression et posture** : Il ne vise pas la tour : il vise vers la droite, vers elle.
- **Animations** : Respiration ; disparaît dans le viseur.
- **Place dans le cadre** : x -40, y 500, 1400 × 1548 px
- **Repères** : ecran (618, 692, 194, 184) ; tete (400, 330)
- **Description pour ChatGPT** : Lui, de dos et de trois-quarts au premier plan gauche, coupé à la taille, appareil levé vers la droite, écran arrière de l’appareil NOIR UNI, éclairé par la lumière dorée de la tour.

### `s12.lui-seul` — Calque · dans la démo

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s12/lui-seul.webp`
- **Cadrage** : Même place, ch. 7.
- **Personnages** : Lui.
- **Expression et posture** : Même pose, mais sous la pluie, épaules mouillées ; il vise la tour.
- **Place dans le cadre** : x -40, y 500, 1400 × 1548 px
- **Repères** : ecran (618, 692, 194, 184) ; tete (400, 330)
- **Description pour ChatGPT** : Même homme, même place, sous la pluie fine, de dos, l’appareil levé vers la tour.

### `s12.elle` — Calque · priorité 1 · dans la démo

- **Dimensions** : 3072 × 2048 px — zoomable (vu dans le viseur) : fournir aussi en ×2, 6144 × 4096
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s12/elle.webp`
- **Cadrage** : Milieu droit, de la tête à la taille (x 1900 → 2720, y 760 → 2048), de trois-quarts tournée vers la gauche, vers la tour.
- **Personnages** : Elle.
- **Expression et posture** : Elle regarde la tour, la tête un peu levée, émerveillée ; la lumière dorée sur sa joue.
- **Animations** : Respiration (le buste se soulève de 0,6 %, pivot à la taille, cycle 3,5 à 4,5 s), micro-balancement de la tête (±0,5°), clignement des yeux toutes les 3 à 6 s (variante « cligne »). Lumière du scintillement sur son visage (générée). Ch. 7 : réapparaît en souvenir sépia.
- **Place dans le cadre** : x 1900, y 740, 840 × 1308 px
- **Repères** : visage (1880, 480, 330, 360)
- **Description pour ChatGPT** : Elle, au milieu droit, de la tête à la taille, de trois-quarts tournée vers la tour à gauche, la tête un peu levée, émerveillée, lumière dorée sur la joue, cheveux longs sur le manteau.

### `s12.elle~tourne` — Variante · dans la démo

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse) — ou simplement l’image maîtresse retouchée : Claude la détoure.
- **Fichier** : `art/s12/elle--tourne.webp`
- **Base** : `s12.elle`
- **Cadrage** : Identique à s12.elle (même image, même position).
- **Personnages** : Elle.
- **Expression et posture** : Après la photo : elle se tourne vers lui, amusée : « Tu ne regardes jamais la tour. »
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change seulement le visage : elle se tourne vers lui (vers la gauche), amusée.

### `s12.elle~sourire` — Variante · dans la démo

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse) — ou simplement l’image maîtresse retouchée : Claude la détoure.
- **Fichier** : `art/s12/elle--sourire.webp`
- **Base** : `s12.elle`
- **Cadrage** : Identique à s12.elle (même image, même position).
- **Personnages** : Elle.
- **Expression et posture** : « Je sais. » : elle sourit, touchée, les yeux qui brillent.
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change seulement le visage : elle sourit, touchée, les yeux brillants.

### `s12.elle~cligne` — Variante · dans la démo

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s12/elle--cligne.webp`
- **Base** : `s12.elle`
- **Cadrage** : Identique à s12.elle (même image, même position).
- **Personnages** : Elle.
- **Expression et posture** : Paupières closes.
- **Animations** : 120 ms toutes les 3 à 6 s.
- **Description pour ChatGPT** : Change seulement le visage : paupières fermées.

## s13 — Sous les illuminations — réchauffer ses mains

*à développer* · chapitres 3, 7

**Lieu.** Une grande rue commerçante décorée (arches de lumières, vitrines animées, sans marques).

**Intention.** Marcher ensemble ; elle a froid ; il réchauffe ses mains.

**Interaction.** Plan large qui glisse doucement (travelling) : ils marchent bras dessus bras dessous. Puis gros plan : prendre ses mains (rapprocher) et souffler dessus (maintenir) — la buée chaude, ses doigts qui se détendent. Ch. 7 : même rue, il marche seul à contre-courant.

**Musique.** Amour ; Solitude au ch. 7.

### `s13.plaque` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s13/plaque.webp`
- **Cadrage** : Plan large d’une grande rue la nuit : arches de lumières au-dessus, vitrines animées de Noël (sans marques), foule floue, pavés mouillés.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Animations** : Travelling latéral lent (la plaque est plus large que l’écran : léger zoom 1,15 et panoramique), foule qui passe (silhouettes générées), lumières.
- **Déclinaisons** : s13.plaque-froide (ch. 7).
- **Description pour ChatGPT** : Grande rue commerçante parisienne la nuit avant Noël, arches de lumières dorées au-dessus de la rue, vitrines de Noël animées sans aucune marque ni texte, foule floue, pavés mouillés, plan large.

### `s13.plaque-froide` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s13/plaque-froide.webp`
- **Cadrage** : Même cadrage.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Description pour ChatGPT** : Même rue, même cadrage, après Noël : quelques décorations éteintes, pluie, foule pressée sous les parapluies.

### `s13.couple` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s13/couple.webp`
- **Cadrage** : Centre, plan moyen de trois-quarts arrière : ils marchent bras dessus bras dessous.
- **Personnages** : Lui et elle.
- **Expression et posture** : Elle, blottie, le regarde en riant ; lui la regarde, elle (pas les vitrines).
- **Animations** : Petit rebond de marche, cheveux et écharpes qui bougent.
- **Place dans le cadre** : x 1000, y 600, 1100 × 1448 px
- **Description pour ChatGPT** : Les deux, plan moyen, de trois-quarts arrière, qui marchent bras dessus bras dessous dans la rue illuminée ; elle le regarde en riant, lui la regarde.

### `s13.lui-seul` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s13/lui-seul.webp`
- **Cadrage** : Centre, ch. 7.
- **Personnages** : Lui.
- **Expression et posture** : Seul, mains dans les poches, il marche à contre-courant de la foule.
- **Place dans le cadre** : x 1150, y 600, 800 × 1448 px
- **Description pour ChatGPT** : Lui seul, de face cette fois, mains dans les poches, qui marche à contre-courant de la foule.

### `s13.mains-plaque` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s13/mains-plaque.webp`
- **Cadrage** : Gros plan sur leurs mains, fond de lumières floues.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Description pour ChatGPT** : Fond de lumières de Noël très floues (bokeh doré et rose), sans rien d’autre.

### `s13.mains-froides` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s13/mains-froides.webp`
- **Cadrage** : Gros plan : ses mains à elle, jointes, les doigts rougis par le froid ; ses mains à lui qui arrivent par la gauche.
- **Personnages** : Leurs mains.
- **Expression et posture** : Elle frotte ses mains ; lui approche les siennes.
- **Place dans le cadre** : x 500, y 600, 2100 × 1100 px
- **Description pour ChatGPT** : Gros plan sur les mains d’une femme jointes et rougies par le froid (bagues dorées), et les mains d’un homme qui approchent par la gauche pour les envelopper.

### `s13.mains-froides~enveloppe` — Variante

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s13/mains-froides--enveloppe.webp`
- **Base** : `s13.mains-froides`
- **Cadrage** : Identique à s13.mains-froides (même image, même position).
- **Personnages** : Leurs mains.
- **Expression et posture** : Les mains de lui enveloppent les siennes.
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change seulement les mains : les mains de l’homme enveloppent celles de la femme.

### `s13.mains-froides~souffle` — Variante

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s13/mains-froides--souffle.webp`
- **Base** : `s13.mains-froides`
- **Cadrage** : Identique à s13.mains-froides (même image, même position).
- **Personnages** : Leurs mains.
- **Expression et posture** : Il approche ses mains jointes de sa bouche à elle — on voit la buée (on garde le cadrage sur les mains).
- **Animations** : Buée générée, puis les doigts se détendent.
- **Description pour ChatGPT** : Les mains jointes remontent un peu, on voit la buée chaude d’un souffle.

## s14 — Le cinéma

*à développer* · chapitres 3

**Lieu.** Une petite salle de cinéma ancienne, fauteuils rouges.

**Intention.** Elle regarde le film ; il regarde la lumière du film sur son visage à elle.

**Interaction.** Maintenir pour la regarder (le film s’efface, son visage s’éclaire) ; relâcher pour regarder l’écran. Elle finit par le surprendre et lui prend la main dans le noir.

**Musique.** Amour, très bas ; la bande-son « du film » assourdie (générée).

### `s14.plaque` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s14/plaque.webp`
- **Cadrage** : Plan rapproché de profil sur deux fauteuils rouges au premier rang du balcon, salle sombre, faisceau du projecteur au-dessus.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Animations** : Lumière de l’écran qui change de couleur et d’intensité (générée).
- **Description pour ChatGPT** : Salle de cinéma ancienne et sombre, deux fauteuils rouges de profil au premier plan, faisceau du projecteur dans la poussière au-dessus. Sans personnages.

### `s14.couple` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s14/couple.webp`
- **Cadrage** : De profil, assis : elle au premier plan droit regardant l’écran (hors champ à droite), lui derrière elle à gauche, tourné vers elle.
- **Personnages** : Lui et elle.
- **Expression et posture** : Elle, émue par le film, une larme qui brille ; lui, la regarde, attendri.
- **Place dans le cadre** : x 400, y 400, 2300 × 1648 px
- **Repères** : visage-elle (1800, 700, 300, 330)
- **Description pour ChatGPT** : Les deux assis au cinéma de profil, éclairés par la lumière de l’écran ; elle regarde le film, émue, une larme qui brille ; lui ne regarde pas l’écran : il la regarde, elle.

### `s14.couple~surpris` — Variante

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s14/couple--surpris.webp`
- **Base** : `s14.couple`
- **Cadrage** : Identique à s14.couple (même image, même position).
- **Personnages** : Lui et elle.
- **Expression et posture** : Elle tourne les yeux vers lui, le surprend à la regarder, sourit ; il ne détourne pas les yeux.
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Repères** : visages (900, 500, 1300, 600)
- **Description pour ChatGPT** : Change seulement les visages : elle tourne les yeux vers lui en souriant, il continue de la regarder.

## s15 — Le dîner

*à développer* · chapitres 3, 4

**Lieu.** Un restaurant élégant, nappes blanches, bougies, vue sur les toits.

**Intention.** Ch. 3 : partager un repas, trinquer. Ch. 4 : le même restaurant ; elle répond à un appel de sa vie à elle ; lui règle l’addition, seul à table un instant.

**Interaction.** Rapprocher les deux verres (trinquer). Ch. 4 : attendre qu’elle revienne ; la bougie baisse avec le temps d’attente.

**Musique.** Amour (ch. 3) ; Sacrifices, harmonie assombrie (ch. 4).

### `s15.plaque` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s15/plaque.webp`
- **Cadrage** : Plan moyen latéral sur une table pour deux près d’une grande fenêtre (toits de Paris, tour au loin).
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Description pour ChatGPT** : Restaurant parisien élégant la nuit, table pour deux nappe blanche près d’une grande fenêtre sur les toits et la tour Eiffel au loin, bougies, fleurs, argenterie. Sans personnages, sans verres.

### `s15.lui` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s15/lui.webp`
- **Cadrage** : Assis à gauche, de trois-quarts.
- **Personnages** : Lui (chemise blanche, veste sombre).
- **Expression et posture** : Il la regarde rire, heureux, un peu fier de l’avoir emmenée là.
- **Place dans le cadre** : x 200, y 500, 1200 × 1548 px
- **Repères** : visage (650, 700, 280, 320)
- **Description pour ChatGPT** : Lui, en chemise blanche et veste sombre, assis à gauche de la table, de trois-quarts, il la regarde, heureux.

### `s15.lui~seul` — Variante

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s15/lui--seul.webp`
- **Base** : `s15.lui`
- **Cadrage** : Identique à s15.lui (même image, même position).
- **Personnages** : Lui (chemise blanche, veste sombre).
- **Expression et posture** : Ch. 4 : il regarde la chaise vide, puis le dossier de l’addition.
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change seulement le visage : il regarde vers la chaise vide, pensif.

### `s15.elle` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s15/elle.webp`
- **Cadrage** : Assise à droite, de trois-quarts, en robe noire.
- **Personnages** : Elle (robe noire, créoles).
- **Expression et posture** : Elle rit, la main sur la poitrine.
- **Place dans le cadre** : x 1800, y 450, 1200 × 1598 px
- **Repères** : visage (2250, 650, 280, 320)
- **Description pour ChatGPT** : Elle, en robe noire simple, assise à droite, de trois-quarts, elle rit, la main sur la poitrine.

### `s15.elle~verre` — Variante

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s15/elle--verre.webp`
- **Base** : `s15.elle`
- **Cadrage** : Identique à s15.elle (même image, même position).
- **Personnages** : Elle (robe noire, créoles).
- **Expression et posture** : Elle lève son verre vers lui, tendre.
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change le visage et le bras : elle lève son verre vers lui, tendre.

### `s15.elle-telephone` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s15/elle-telephone.webp`
- **Cadrage** : Ch. 4 : même place, elle répond au téléphone, tournée vers la fenêtre.
- **Personnages** : Elle.
- **Expression et posture** : Préoccupée, une main sur le front ; ce n’est pas contre lui : c’est sa vie.
- **Place dans le cadre** : x 1800, y 450, 1200 × 1598 px
- **Description pour ChatGPT** : Même femme, même place, au téléphone, tournée vers la fenêtre, préoccupée, une main sur le front.

### `s15.verres` — Objet / sprite

- **Dimensions** : 1200 × 800 px
- **Format** : PNG transparent, objet seul, vu sous l’angle de la scène
- **Fichier** : `art/s15/verres.webp`
- **Cadrage** : Deux verres à pied, séparés.
- **Personnages** : Aucun.
- **Animations** : Rapprochés par le joueur : tintement.
- **Description pour ChatGPT** : Deux verres de vin rouge à pied, séparés, sur fond transparent.

### `s15.addition` — Objet / sprite

- **Dimensions** : 600 × 500 px
- **Format** : PNG transparent, objet seul, vu sous l’angle de la scène
- **Fichier** : `art/s15/addition.webp`
- **Cadrage** : Le dossier de l’addition, fermé.
- **Personnages** : Aucun.
- **Description pour ChatGPT** : Un dossier d’addition en cuir fermé posé sur une nappe, sur fond transparent.

## s16 — Chez elle — s’endormir

*à développer* · chapitres 3, 5

**Lieu.** Son salon à elle : une grande fenêtre sur Paris enneigé, livres, photos de sa vie avant lui, plaids.

**Intention.** Ch. 3 : ils s’endorment l’un près de l’autre ; il la contemple ; un baiser sur le front. Ch. 5 : le même canapé ; elle s’éloigne de quelques centimètres quand il serre trop sa main.

**Interaction.** Ch. 3 : maintenir pour la regarder dormir ; un toucher long pour le baiser sur le front. Ch. 5 : tenir sa main ; tenir trop longtemps la fait doucement se retirer.

**Musique.** Ch. 3 : Amour, puis piano presque seul. Ch. 5 : Attente.

### `s16.plaque` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s16/plaque.webp`
- **Cadrage** : Plan moyen : le canapé devant la grande fenêtre (comme une scène de théâtre), Paris enneigé dehors, lampe, étagères ; les photos encadrées de sa vie à elle (amis, famille, voyages, un passé) sur les étagères.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Déclinaisons** : s16.plaque-aube (lumière bleue du petit matin) ; s16.plaque-froide (ch. 5).
- **Description pour ChatGPT** : Salon parisien chaleureux la nuit : canapé devant une grande fenêtre à petits carreaux sur les toits enneigés et un monument illuminé, lampe, plaids, étagères de livres, photos encadrées de sa vie (famille, amis, voyages), plantes, table basse avec deux tasses. Sans personnages.

### `s16.plaque-aube` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s16/plaque-aube.webp`
- **Cadrage** : Même cadrage.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Description pour ChatGPT** : Même salon, même cadrage, au petit matin : lumière bleue pâle, lampe éteinte, neige qui tombe.

### `s16.plaque-froide` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s16/plaque-froide.webp`
- **Cadrage** : Même cadrage.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Description pour ChatGPT** : Même salon, même cadrage, une autre soirée : lumière plus froide, pluie sur la vitre, tasses non touchées.

### `s16.dorment` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s16/dorment.webp`
- **Cadrage** : Sur le canapé, sous une couverture : elle endormie, la tête sur son épaule ; lui éveillé.
- **Personnages** : Lui et elle.
- **Expression et posture** : Elle dort, paisible ; lui la regarde dormir, attendri, sans oser bouger.
- **Animations** : Respiration lente et décalée des deux ; mèche qui bouge.
- **Place dans le cadre** : x 900, y 900, 1500 × 1000 px
- **Repères** : visages (1300, 900, 700, 400)
- **Description pour ChatGPT** : Les deux sur le canapé sous une couverture : elle endormie, la tête sur l’épaule de l’homme, paisible ; lui éveillé, il la regarde dormir.

### `s16.dorment~baiser` — Variante

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s16/dorment--baiser.webp`
- **Base** : `s16.dorment`
- **Cadrage** : Identique à s16.dorment (même image, même position).
- **Personnages** : Lui et elle.
- **Expression et posture** : Il dépose un baiser sur son front ; elle sourit dans son sommeil.
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change seulement les visages : il dépose un baiser sur son front, elle sourit dans son sommeil.

### `s16.distance` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s16/distance.webp`
- **Cadrage** : Ch. 5 : assis au même canapé, une main tenue, mais elle regarde ailleurs.
- **Personnages** : Lui et elle.
- **Expression et posture** : Lui tient sa main, inquiet ; elle, fatiguée, regarde son téléphone.
- **Place dans le cadre** : x 800, y 800, 1600 × 1100 px
- **Description pour ChatGPT** : Les deux assis sur le même canapé ; il lui tient la main, inquiet ; elle regarde son téléphone, fatiguée.

### `s16.distance~retire` — Variante

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s16/distance--retire.webp`
- **Base** : `s16.distance`
- **Cadrage** : Identique à s16.distance (même image, même position).
- **Personnages** : Lui et elle.
- **Expression et posture** : Elle retire doucement sa main, sans le regarder.
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change seulement les mains et son visage à elle : elle retire doucement sa main.

## s17 — L’agenda

*à développer* · chapitres 4

**Lieu.** Gros plan sur son agenda de la semaine, vue de dessus.

**Intention.** Il déplace toute sa vie pour pouvoir la voir.

**Interaction.** Des cartes de ses activités (dessin, amis, sommeil, exposition, famille) occupent la semaine ; une carte « elle ? » arrive : pour la poser, le joueur doit sortir les siennes de l’agenda. Les cartes sorties tombent hors champ et ne reviennent pas.

**Musique.** Sacrifices : une couche disparaît à chaque carte retirée.

### `s17.plaque` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s17/plaque.webp`
- **Cadrage** : Vue de dessus, agenda de semaine ouvert (7 colonnes), posé sur le bureau de sa chambre ; cases vides.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Description pour ChatGPT** : Vue de dessus d’un agenda papier ouvert sur une semaine de décembre, sept colonnes vides, sur un bureau en bois, tasse et crayons autour, lumière de lampe. Aucun texte lisible.

### `s17.carte-dessin` — Objet / sprite

- **Dimensions** : 500 × 360 px
- **Format** : PNG transparent, objet seul, vu sous l’angle de la scène
- **Fichier** : `art/s17/carte-dessin.webp`
- **Cadrage** : Carte en papier épais aux coins arrondis, illustrée d’un pictogramme peint : un petit carnet et un crayon.
- **Personnages** : Aucun.
- **Animations** : Se déplace au doigt ; tombe hors champ en tournoyant quand on la sort.
- **Description pour ChatGPT** : Petite carte en papier épais aux coins arrondis, illustrée d’un pictogramme peint à l’aquarelle : un petit carnet et un crayon. Sur fond transparent, aucun texte.

### `s17.carte-amis` — Objet / sprite

- **Dimensions** : 500 × 360 px
- **Format** : PNG transparent, objet seul, vu sous l’angle de la scène
- **Fichier** : `art/s17/carte-amis.webp`
- **Cadrage** : Carte en papier épais aux coins arrondis, illustrée d’un pictogramme peint : trois verres qui trinquent.
- **Personnages** : Aucun.
- **Animations** : Se déplace au doigt ; tombe hors champ en tournoyant quand on la sort.
- **Description pour ChatGPT** : Petite carte en papier épais aux coins arrondis, illustrée d’un pictogramme peint à l’aquarelle : trois verres qui trinquent. Sur fond transparent, aucun texte.

### `s17.carte-sommeil` — Objet / sprite

- **Dimensions** : 500 × 360 px
- **Format** : PNG transparent, objet seul, vu sous l’angle de la scène
- **Fichier** : `art/s17/carte-sommeil.webp`
- **Cadrage** : Carte en papier épais aux coins arrondis, illustrée d’un pictogramme peint : une lune et un oreiller.
- **Personnages** : Aucun.
- **Animations** : Se déplace au doigt ; tombe hors champ en tournoyant quand on la sort.
- **Description pour ChatGPT** : Petite carte en papier épais aux coins arrondis, illustrée d’un pictogramme peint à l’aquarelle : une lune et un oreiller. Sur fond transparent, aucun texte.

### `s17.carte-exposition` — Objet / sprite

- **Dimensions** : 500 × 360 px
- **Format** : PNG transparent, objet seul, vu sous l’angle de la scène
- **Fichier** : `art/s17/carte-exposition.webp`
- **Cadrage** : Carte en papier épais aux coins arrondis, illustrée d’un pictogramme peint : un cadre vide sur un mur.
- **Personnages** : Aucun.
- **Animations** : Se déplace au doigt ; tombe hors champ en tournoyant quand on la sort.
- **Description pour ChatGPT** : Petite carte en papier épais aux coins arrondis, illustrée d’un pictogramme peint à l’aquarelle : un cadre vide sur un mur. Sur fond transparent, aucun texte.

### `s17.carte-famille` — Objet / sprite

- **Dimensions** : 500 × 360 px
- **Format** : PNG transparent, objet seul, vu sous l’angle de la scène
- **Fichier** : `art/s17/carte-famille.webp`
- **Cadrage** : Carte en papier épais aux coins arrondis, illustrée d’un pictogramme peint : une maison avec une fenêtre allumée.
- **Personnages** : Aucun.
- **Animations** : Se déplace au doigt ; tombe hors champ en tournoyant quand on la sort.
- **Description pour ChatGPT** : Petite carte en papier épais aux coins arrondis, illustrée d’un pictogramme peint à l’aquarelle : une maison avec une fenêtre allumée. Sur fond transparent, aucun texte.

### `s17.carte-musique` — Objet / sprite

- **Dimensions** : 500 × 360 px
- **Format** : PNG transparent, objet seul, vu sous l’angle de la scène
- **Fichier** : `art/s17/carte-musique.webp`
- **Cadrage** : Carte en papier épais aux coins arrondis, illustrée d’un pictogramme peint : une guitare.
- **Personnages** : Aucun.
- **Animations** : Se déplace au doigt ; tombe hors champ en tournoyant quand on la sort.
- **Description pour ChatGPT** : Petite carte en papier épais aux coins arrondis, illustrée d’un pictogramme peint à l’aquarelle : une guitare. Sur fond transparent, aucun texte.

### `s17.carte-elle` — Objet / sprite

- **Dimensions** : 500 × 360 px
- **Format** : PNG transparent, objet seul, vu sous l’angle de la scène
- **Fichier** : `art/s17/carte-elle.webp`
- **Cadrage** : Carte en papier épais aux coins arrondis, illustrée d’un pictogramme peint : une créole dorée et une écharpe crème.
- **Personnages** : Aucun.
- **Animations** : Se déplace au doigt ; tombe hors champ en tournoyant quand on la sort.
- **Description pour ChatGPT** : Petite carte en papier épais aux coins arrondis, illustrée d’un pictogramme peint à l’aquarelle : une créole dorée et une écharpe crème. Sur fond transparent, aucun texte.

## s18 — Le téléphone

*à développer* · chapitres 5

**Lieu.** Sa table de chevet, la nuit.

**Intention.** L’attente d’un message. Plus il regarde, plus la chambre s’assombrit.

**Interaction.** Le joueur peut prendre le téléphone autant qu’il veut : à chaque fois, l’écran s’allume sur « rien », la pièce perd un peu de lumière et la musique devient plus fragile. S’il ne le touche plus pendant un long moment, un message finit par arriver — court.

**Musique.** Attente ; fragilité qui augmente à chaque coup d’œil.

### `s18.plaque` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s18/plaque.webp`
- **Cadrage** : Gros plan sur une table de chevet la nuit : lampe éteinte, verre d’eau, livre, et un emplacement pour le téléphone au centre.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Description pour ChatGPT** : Gros plan sur une table de chevet la nuit, lampe éteinte, verre d’eau, livre corné, réveil, lumière de la ville par la fenêtre. Sans téléphone.

### `s18.telephone` — Objet / sprite

- **Dimensions** : 900 × 1300 px
- **Format** : PNG transparent, objet seul, vu sous l’angle de la scène
- **Fichier** : `art/s18/telephone.webp`
- **Cadrage** : Un téléphone posé à plat, écran éteint, vu de trois-quarts dessus.
- **Personnages** : Aucun.
- **Animations** : L’écran s’allume (lumière générée sur la zone « écran », contenu écrit à la main par le jeu).
- **Repères** : ecran (120, 100, 660, 1100)
- **Description pour ChatGPT** : Un smartphone sans marque posé à plat, écran noir, vu de trois-quarts dessus, sur fond transparent.

### `s18.main` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s18/main.webp`
- **Cadrage** : Sa main qui prend le téléphone, entrant par la droite.
- **Personnages** : Sa main.
- **Expression et posture** : Hésitante.
- **Place dans le cadre** : x 1700, y 700, 1372 × 900 px
- **Description pour ChatGPT** : La main d’un homme qui se tend pour prendre un téléphone sur une table de chevet, entrant par la droite, sur fond transparent.

## s19 — Place de Clichy

*à développer* · chapitres 5, 7

**Lieu.** Sous la pluie, près de la bouche de métro Art nouveau ; la statue du maréchal Moncey.

**Intention.** Il l’attend. Elle est en retard. Elle arrive enfin ; ils s’enlacent — mais ses yeux à elle sont ailleurs. Au ch. 7, il revient seul ; les autres couples continuent de rire.

**Interaction.** Attendre (le temps passe vraiment ; aucun compte à rebours). Puis l’étreinte : maintenir pour la serrer ; plus on serre longtemps, plus elle regarde ailleurs.

**Musique.** Choisis-moi : Attente, puis le thème qui ne se résout pas.

### `s19.plaque` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s19/plaque.webp`
- **Cadrage** : Plan moyen : à gauche l’entrée de métro Art nouveau (sans nom lisible), au fond la statue du maréchal Moncey sur son piédestal, cafés à auvents rouges, voitures et feux, pavés et trottoirs mouillés qui reflètent tout.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Animations** : Pluie, circulation (sprites s19.voitures), feux qui changent, reflets.
- **Déclinaisons** : s19.plaque-froide (ch. 7).
- **Description pour ChatGPT** : Place de Clichy à Paris la nuit sous la pluie, entrée de métro Art nouveau à gauche, statue du maréchal Moncey sur son haut piédestal au fond, cafés aux auvents rouges, voitures aux phares flous, feu tricolore, reflets sur les pavés mouillés, banc vert au premier plan. Sans personnages principaux, aucun texte lisible.

### `s19.plaque-froide` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s19/plaque-froide.webp`
- **Cadrage** : Même cadrage.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Description pour ChatGPT** : Même place, même cadrage, une autre nuit : plus froide, plus vide, quelques couples qui rient sous un parapluie.

### `s19.voitures` — Objet / sprite

- **Dimensions** : 2400 × 400 px
- **Format** : PNG transparent, objet seul, vu sous l’angle de la scène
- **Fichier** : `art/s19/voitures.webp`
- **Cadrage** : Trois silhouettes de voitures floues avec phares et feux arrière (sprites alignés).
- **Personnages** : Aucun.
- **Animations** : Traversent la place en boucle.
- **Description pour ChatGPT** : Trois voitures parisiennes floues par le mouvement, phares allumés, peintes, alignées sur fond transparent.

### `s19.lui-attend` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s19/lui-attend.webp`
- **Cadrage** : Près du métro, de trois-quarts, sous la pluie.
- **Personnages** : Lui (manteau gris).
- **Expression et posture** : Il attend, regarde son téléphone puis la rue ; les épaules mouillées.
- **Animations** : Respiration (le buste se soulève de 0,6 %, pivot à la taille, cycle 3,5 à 4,5 s), micro-balancement de la tête (±0,5°), clignement des yeux toutes les 3 à 6 s (variante « cligne »).
- **Place dans le cadre** : x 500, y 500, 900 × 1548 px
- **Description pour ChatGPT** : Lui, debout près de l’entrée du métro sous la pluie, manteau gris, il regarde son téléphone puis la rue, épaules mouillées.

### `s19.etreinte` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s19/etreinte.webp`
- **Cadrage** : Plan rapproché sur le banc : il l’enlace par derrière, joue contre ses cheveux.
- **Personnages** : Lui et elle.
- **Expression et posture** : Ch. 5 : lui, yeux fermés, il s’accroche ; elle, les yeux ouverts, regarde au loin.
- **Place dans le cadre** : x 600, y 300, 1800 × 1748 px
- **Repères** : visages (1000, 400, 1000, 600)
- **Description pour ChatGPT** : Plan rapproché sur un banc sous la pluie : il l’enlace par derrière, joue contre ses cheveux, les yeux fermés ; elle, dans ses bras, garde les yeux ouverts et regarde au loin.

### `s19.etreinte~heureuse` — Variante

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s19/etreinte--heureuse.webp`
- **Base** : `s19.etreinte`
- **Cadrage** : Identique à s19.etreinte (même image, même position).
- **Personnages** : Lui et elle.
- **Expression et posture** : Version du souvenir (ch. 7) : elle a les yeux fermés et sourit, blottie.
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change seulement le visage de la femme : yeux fermés, elle sourit, blottie.

## s20 — La vitre du café

*à développer* · chapitres 5

**Lieu.** Dehors, devant la vitre embuée d’un café.

**Intention.** La jalousie, sans méchanceté : elle rit avec quelqu’un d’autre ; c’est lui qui se voit dans la vitre.

**Interaction.** Essuyer la buée au doigt (dessiner) : plus il essuie, plus on voit clair — et plus son propre reflet apparaît par-dessus.

**Musique.** Attente, accords irrésolus.

### `s20.plaque` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s20/plaque.webp`
- **Cadrage** : De face, la vitre du café la nuit ; à l’intérieur, une table chaleureuse (personnages en calque).
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Description pour ChatGPT** : Vitre d’un café parisien la nuit vue de l’extérieur, intérieur chaleureux et flou, lumières dorées. Sans personnages.

### `s20.interieur` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s20/interieur.webp`
- **Cadrage** : À l’intérieur : elle rit avec un ami (un homme de son âge) et une amie.
- **Personnages** : Elle, un ami, une amie.
- **Expression et posture** : Elle rit vraiment, détendue — un rire qu’il ne lui connaît pas.
- **Place dans le cadre** : x 800, y 500, 1700 × 1300 px
- **Description pour ChatGPT** : À l’intérieur du café, à travers la vitre : la femme rit, détendue, avec un ami de son âge et une amie, autour d’une table.

### `s20.buee` — Masque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent, buée blanche irrégulière
- **Fichier** : `art/s20/buee.webp`
- **Cadrage** : Couche de buée qui couvre la vitre.
- **Animations** : Effacée au doigt (gomme générée), se reforme lentement.
- **Description pour ChatGPT** : Texture de buée blanche sur une vitre, gouttelettes, sur fond transparent, couvrant tout le cadre.

### `s20.reflet` — Calque

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s20/reflet.webp`
- **Cadrage** : Son reflet dans la vitre.
- **Personnages** : Lui.
- **Expression et posture** : Le visage fermé, les yeux tristes.
- **Animations** : Mode « écran », apparaît à mesure que la buée s’efface.
- **Place dans le cadre** : x 300, y 200, 1100 × 1848 px
- **Description pour ChatGPT** : Le reflet bleuté d’un homme dans une vitre, visage fermé, yeux tristes, semi-transparent.

## s21 — Gros plans de la rupture

*à développer* · chapitres 6

**Lieu.** Les marches de Montmartre (même nuit que s04 froide).

**Intention.** Elle n’est pas méchante : elle a mal aussi. Lui comprend avant qu’elle parle.

**Interaction.** Champ / contrechamp lent ; aucun geste demandé : on écoute. Puis les mains (s03, ch. 6).

**Musique.** Rupture : le violoncelle prend le thème.

### `s21.fond` — Plaque (décor) · priorité 1

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s21/fond.webp`
- **Cadrage** : Fond flou des lumières de Paris, nuit froide.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Description pour ChatGPT** : Fond très flou de lumières de ville la nuit, bleu et or, bokeh, aucune forme nette.

### `s21.elle` — Calque · priorité 1

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s21/elle.webp`
- **Cadrage** : Gros plan visage, trois-quarts gauche.
- **Personnages** : Elle.
- **Expression et posture** : Les yeux pleins de larmes, les lèvres qui tremblent ; elle le regarde en face : « Je ne peux pas. »
- **Animations** : Une larme qui coule (générée depuis « larme »), respiration courte, cheveux soulevés par le vent.
- **Place dans le cadre** : x 700, y 100, 1700 × 1948 px
- **Repères** : visage (1100, 400, 900, 1100) ; larme (1650, 1000)
- **Description pour ChatGPT** : Gros plan du visage de la femme de trois-quarts, les yeux pleins de larmes, lèvres qui tremblent, elle regarde en face, digne et triste.

### `s21.elle~baisse` — Variante

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s21/elle--baisse.webp`
- **Base** : `s21.elle`
- **Cadrage** : Identique à s21.elle (même image, même position).
- **Personnages** : Elle.
- **Expression et posture** : Elle baisse les yeux.
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change seulement le visage : elle baisse les yeux, une larme coule.

### `s21.lui` — Calque · priorité 1

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s21/lui.webp`
- **Cadrage** : Gros plan visage, trois-quarts droit.
- **Personnages** : Lui.
- **Expression et posture** : Il a compris. Il ne pleure pas encore ; ses yeux rougissent ; un sourire qui essaie de tenir.
- **Place dans le cadre** : x 700, y 100, 1700 × 1948 px
- **Repères** : visage (1100, 400, 900, 1100)
- **Description pour ChatGPT** : Gros plan du visage de l’homme de trois-quarts, il a compris, les yeux qui rougissent, un sourire qui essaie de tenir.

### `s21.lui~larmes` — Variante

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s21/lui--larmes.webp`
- **Base** : `s21.lui`
- **Cadrage** : Identique à s21.lui (même image, même position).
- **Personnages** : Lui.
- **Expression et posture** : Les larmes viennent, sans bruit.
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change seulement le visage : les larmes viennent, sans bruit.

## s22 — L’album

*jouable en partie (album de fin)* · chapitres 7

**Lieu.** L’album photo, ouvert sur ses genoux.

**Intention.** Presque toutes les photos sont d’elle. Lui apparaît une seule fois. On n’est pas obligé de les effacer.

**Interaction.** Tourner les pages ; toucher une photo fait revenir le son et la musique de ce souvenir, quelques secondes. Les photos prises par le joueur s’y ajoutent.

**Musique.** Solitude ; à chaque photo, un écho de l’état musical du souvenir.

### `s22.plaque` — Plaque (décor)

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s22/plaque.webp`
- **Cadrage** : Vue de dessus, double page d’album aux pages noires mates, coins photo dorés, posé sur un plaid.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Description pour ChatGPT** : Vue de dessus d’un album photo ouvert, pages noires mates, petits coins photo dorés vides, sur un plaid en laine, lumière douce.

### `s22.photo-01` — Photo de l’album

- **Dimensions** : 1536 × 1024 px
- **Format** : PNG opaque 1536 × 1024 (telle que sortie de ChatGPT : c’est une photo dans l’histoire)
- **Fichier** : `art/s22/photo-01.webp`
- **Cadrage** : Photo prise par lui (sauf la 11), cadrage spontané, un peu de travers.
- **Personnages** : Elle
- **Expression et posture** : elle au café, les mains autour du vin chaud, qui rit
- **Animations** : Posée dans l’album ; toucher la fait revenir (son du souvenir, quelques secondes).
- **Description pour ChatGPT** : Photo instantanée peinte (même style), cadrage spontané un peu de travers, lumière d’hiver : elle au café, les mains autour du vin chaud, qui rit.

### `s22.photo-02` — Photo de l’album

- **Dimensions** : 1536 × 1024 px
- **Format** : PNG opaque 1536 × 1024 (telle que sortie de ChatGPT : c’est une photo dans l’histoire)
- **Fichier** : `art/s22/photo-02.webp`
- **Cadrage** : Photo prise par lui (sauf la 11), cadrage spontané, un peu de travers.
- **Personnages** : Elle
- **Expression et posture** : elle endormie sur le canapé, un plaid sur les épaules
- **Animations** : Posée dans l’album ; toucher la fait revenir (son du souvenir, quelques secondes).
- **Description pour ChatGPT** : Photo instantanée peinte (même style), cadrage spontané un peu de travers, lumière d’hiver : elle endormie sur le canapé, un plaid sur les épaules.

### `s22.photo-03` — Photo de l’album

- **Dimensions** : 1536 × 1024 px
- **Format** : PNG opaque 1536 × 1024 (telle que sortie de ChatGPT : c’est une photo dans l’histoire)
- **Fichier** : `art/s22/photo-03.webp`
- **Cadrage** : Photo prise par lui (sauf la 11), cadrage spontané, un peu de travers.
- **Personnages** : Elle
- **Expression et posture** : elle qui gagne au billard, bras levés
- **Animations** : Posée dans l’album ; toucher la fait revenir (son du souvenir, quelques secondes).
- **Description pour ChatGPT** : Photo instantanée peinte (même style), cadrage spontané un peu de travers, lumière d’hiver : elle qui gagne au billard, bras levés.

### `s22.photo-04` — Photo de l’album

- **Dimensions** : 1536 × 1024 px
- **Format** : PNG opaque 1536 × 1024 (telle que sortie de ChatGPT : c’est une photo dans l’histoire)
- **Fichier** : `art/s22/photo-04.webp`
- **Cadrage** : Photo prise par lui (sauf la 11), cadrage spontané, un peu de travers.
- **Personnages** : Elle
- **Expression et posture** : elle de dos devant la tour Eiffel
- **Animations** : Posée dans l’album ; toucher la fait revenir (son du souvenir, quelques secondes).
- **Description pour ChatGPT** : Photo instantanée peinte (même style), cadrage spontané un peu de travers, lumière d’hiver : elle de dos devant la tour Eiffel.

### `s22.photo-05` — Photo de l’album

- **Dimensions** : 1536 × 1024 px
- **Format** : PNG opaque 1536 × 1024 (telle que sortie de ChatGPT : c’est une photo dans l’histoire)
- **Fichier** : `art/s22/photo-05.webp`
- **Cadrage** : Photo prise par lui (sauf la 11), cadrage spontané, un peu de travers.
- **Personnages** : Elle
- **Expression et posture** : elle qui mange une crêpe dans la rue, du sucre sur le nez
- **Animations** : Posée dans l’album ; toucher la fait revenir (son du souvenir, quelques secondes).
- **Description pour ChatGPT** : Photo instantanée peinte (même style), cadrage spontané un peu de travers, lumière d’hiver : elle qui mange une crêpe dans la rue, du sucre sur le nez.

### `s22.photo-06` — Photo de l’album

- **Dimensions** : 1536 × 1024 px
- **Format** : PNG opaque 1536 × 1024 (telle que sortie de ChatGPT : c’est une photo dans l’histoire)
- **Fichier** : `art/s22/photo-06.webp`
- **Cadrage** : Photo prise par lui (sauf la 11), cadrage spontané, un peu de travers.
- **Personnages** : Elle
- **Expression et posture** : elle devant une vitrine de Noël, émerveillée
- **Animations** : Posée dans l’album ; toucher la fait revenir (son du souvenir, quelques secondes).
- **Description pour ChatGPT** : Photo instantanée peinte (même style), cadrage spontané un peu de travers, lumière d’hiver : elle devant une vitrine de Noël, émerveillée.

### `s22.photo-07` — Photo de l’album

- **Dimensions** : 1536 × 1024 px
- **Format** : PNG opaque 1536 × 1024 (telle que sortie de ChatGPT : c’est une photo dans l’histoire)
- **Fichier** : `art/s22/photo-07.webp`
- **Cadrage** : Photo prise par lui (sauf la 11), cadrage spontané, un peu de travers.
- **Personnages** : Elle
- **Expression et posture** : elle au cinéma, profil éclairé par l’écran
- **Animations** : Posée dans l’album ; toucher la fait revenir (son du souvenir, quelques secondes).
- **Description pour ChatGPT** : Photo instantanée peinte (même style), cadrage spontané un peu de travers, lumière d’hiver : elle au cinéma, profil éclairé par l’écran.

### `s22.photo-08` — Photo de l’album

- **Dimensions** : 1536 × 1024 px
- **Format** : PNG opaque 1536 × 1024 (telle que sortie de ChatGPT : c’est une photo dans l’histoire)
- **Fichier** : `art/s22/photo-08.webp`
- **Cadrage** : Photo prise par lui (sauf la 11), cadrage spontané, un peu de travers.
- **Personnages** : Elle
- **Expression et posture** : elle qui le regarde, juste au-dessus de l’objectif
- **Animations** : Posée dans l’album ; toucher la fait revenir (son du souvenir, quelques secondes).
- **Description pour ChatGPT** : Photo instantanée peinte (même style), cadrage spontané un peu de travers, lumière d’hiver : elle qui le regarde, juste au-dessus de l’objectif.

### `s22.photo-09` — Photo de l’album

- **Dimensions** : 1536 × 1024 px
- **Format** : PNG opaque 1536 × 1024 (telle que sortie de ChatGPT : c’est une photo dans l’histoire)
- **Fichier** : `art/s22/photo-09.webp`
- **Cadrage** : Photo prise par lui (sauf la 11), cadrage spontané, un peu de travers.
- **Personnages** : Elle
- **Expression et posture** : elle qui tient un cadeau emballé
- **Animations** : Posée dans l’album ; toucher la fait revenir (son du souvenir, quelques secondes).
- **Description pour ChatGPT** : Photo instantanée peinte (même style), cadrage spontané un peu de travers, lumière d’hiver : elle qui tient un cadeau emballé.

### `s22.photo-10` — Photo de l’album

- **Dimensions** : 1536 × 1024 px
- **Format** : PNG opaque 1536 × 1024 (telle que sortie de ChatGPT : c’est une photo dans l’histoire)
- **Fichier** : `art/s22/photo-10.webp`
- **Cadrage** : Photo prise par lui (sauf la 11), cadrage spontané, un peu de travers.
- **Personnages** : Elle
- **Expression et posture** : elle sous un parapluie, place de Clichy
- **Animations** : Posée dans l’album ; toucher la fait revenir (son du souvenir, quelques secondes).
- **Description pour ChatGPT** : Photo instantanée peinte (même style), cadrage spontané un peu de travers, lumière d’hiver : elle sous un parapluie, place de Clichy.

### `s22.photo-11` — Photo de l’album

- **Dimensions** : 1536 × 1024 px
- **Format** : PNG opaque 1536 × 1024 (telle que sortie de ChatGPT : c’est une photo dans l’histoire)
- **Fichier** : `art/s22/photo-11.webp`
- **Cadrage** : Photo prise par lui (sauf la 11), cadrage spontané, un peu de travers.
- **Personnages** : Lui
- **Expression et posture** : le seul portrait de LUI : pris par elle, flou, il rit, les yeux plissés
- **Animations** : Posée dans l’album ; toucher la fait revenir (son du souvenir, quelques secondes).
- **Description pour ChatGPT** : Photo instantanée peinte (même style), cadrage spontané un peu de travers, lumière d’hiver : le seul portrait de LUI : pris par elle, flou, il rit, les yeux plissés.

### `s22.photo-12` — Photo de l’album

- **Dimensions** : 1536 × 1024 px
- **Format** : PNG opaque 1536 × 1024 (telle que sortie de ChatGPT : c’est une photo dans l’histoire)
- **Fichier** : `art/s22/photo-12.webp`
- **Cadrage** : Photo prise par lui (sauf la 11), cadrage spontané, un peu de travers.
- **Personnages** : Personne
- **Expression et posture** : une photo vide : un coin de rue de Montmartre, sans personne
- **Animations** : Posée dans l’album ; toucher la fait revenir (son du souvenir, quelques secondes).
- **Description pour ChatGPT** : Photo instantanée peinte (même style), cadrage spontané un peu de travers, lumière d’hiver : une photo vide : un coin de rue de Montmartre, sans personne.

## s23 — Le dessin retrouvé

*à développer* · chapitres 8

**Lieu.** Son bureau, au matin, carnet ouvert.

**Intention.** Il ne l’oublie pas. Il recommence à vivre. Le joueur dessine librement et fait revenir des couleurs.

**Interaction.** Dessin libre au doigt (crayon, puis aquarelle) sur s07.plaque ; chaque trait ramène de la couleur dans la chambre (s06.plaque-matin s’éclaire). Aucun objectif, aucun « bon » dessin.

**Musique.** Reconstruction : le thème revient au piano ; quelques violons quand les couleurs reviennent.

### `s23.lui-dessine` — Calque · priorité 1

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s23/lui-dessine.webp`
- **Cadrage** : Plan moyen de trois-quarts face, au bureau, lumière du matin.
- **Personnages** : Lui.
- **Expression et posture** : Concentré, apaisé ; pour la première fois, il se regarde faire quelque chose pour lui.
- **Place dans le cadre** : x 900, y 400, 1300 × 1648 px
- **Repères** : visage (1350, 650, 300, 340)
- **Description pour ChatGPT** : Lui au bureau sous la fenêtre ouverte, de trois-quarts face, il dessine dans son carnet, concentré et apaisé, lumière dorée du matin d’hiver.

### `s23.lui-dessine~leve` — Variante

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048 : l’image maîtresse retouchée sur le visage seulement (le jeu découpe la zone « visage »)
- **Fichier** : `art/s23/lui-dessine--leve.webp`
- **Base** : `s23.lui-dessine`
- **Cadrage** : Identique à s23.lui-dessine (même image, même position).
- **Personnages** : Lui.
- **Expression et posture** : Il lève les yeux de son dessin et regarde devant lui, un léger sourire.
- **Animations** : Fondu enchaîné de 0,25 à 0,6 s depuis l’expression précédente.
- **Description pour ChatGPT** : Change seulement le visage : il lève les yeux et regarde devant lui, léger sourire.

## s24 — Le balcon, au matin

*à développer* · chapitres 8

**Lieu.** Le petit balcon de sa chambre, Paris au lever du jour.

**Intention.** Le personnage regarde devant lui. « Je voulais tellement que tu me choisisses. » « J’ai fini par oublier de me choisir moi-même. » « Je ne regrette pas de t’avoir aimée. » Écran noir. Les dernières notes.

**Interaction.** Aucune : on regarde, on lit. Le joueur peut seulement rester.

**Musique.** Reconstruction, coda : sol – mi♭ – ré… puis enfin mi♭.

### `s24.plaque` — Plaque (décor) · priorité 1

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG opaque 3072 × 2048
- **Fichier** : `art/s24/plaque.webp`
- **Cadrage** : Plan large depuis l’intérieur : la porte-fenêtre ouverte, le balcon en fer forgé, Paris au lever du jour (rose, or, brume), la tour Eiffel au loin.
- **Personnages** : Aucun (décor seul : la « plaque »).
- **Animations** : Lever du jour (lumière qui monte, générée), oiseaux lointains, fumée des cheminées.
- **Description pour ChatGPT** : Petit balcon en fer forgé d’une chambre sous les toits, porte-fenêtre ouverte, Paris au lever du jour d’hiver, ciel rose et or, brume, la tour Eiffel au loin, plante sur le balcon.

### `s24.lui` — Calque · priorité 1

- **Dimensions** : 3072 × 2048 px
- **Format** : PNG transparent plein cadre 3072 × 2048 (le personnage à sa place exacte dans l’image maîtresse)
- **Fichier** : `art/s24/lui.webp`
- **Cadrage** : Sur le balcon, de dos, appuyé à la rambarde.
- **Personnages** : Lui.
- **Expression et posture** : De dos, les mains sur la rambarde, il regarde devant lui ; les épaules libres.
- **Animations** : Respiration lente ; les cheveux bougent dans l’air du matin.
- **Place dans le cadre** : x 1100, y 500, 900 × 1548 px
- **Description pour ChatGPT** : Lui sur le balcon, de dos, les mains sur la rambarde en fer forgé, il regarde Paris au lever du jour, épaules détendues.
