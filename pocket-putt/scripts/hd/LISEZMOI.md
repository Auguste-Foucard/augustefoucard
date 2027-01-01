# Balles en haute définition

Une image 1024 × 1024 par balle illustrée, dans `static/img/hd/<case>.webp` (`case` = `img` dans `src/shared/data.ts`). Le jeu ne la charge qu'à l'ouverture de la fiche.

Pour une nouvelle balle : l'ajouter à `static/img/balls.webp`, puis lancer ces outils dans un dossier de travail. Si l'illustration d'origine fait déjà 1024, la poser directement dans `static/img/hd`, plein cadre et sans reflet peint.

1. `npm i --prefix up @upscalerjs/esrgan-thick` et `pip install onnx onnxruntime opencv-python`, puis `1-modele.py` : prépare le modèle d'agrandissement (licence MIT), une seule fois.
2. `2-agrandir.py 0` et `2-agrandir.py 1` : agrandit chaque case par quatre, en redessinant les contours.
3. `3-nettoyer.py 0 1` : retire le reflet peint (la lumière de la fiche est fixe alors que la balle tourne) et écrit l'image finale. La place du reflet de chaque balle est dans la table `M`.

Une balle sans image HD garde son dessin habituel dans la vitrine ; `test/vitrine.test.ts` signale l'oubli.
