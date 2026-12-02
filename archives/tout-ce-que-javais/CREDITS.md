# Tout ce que j’avais — crédits et licences

## Musique
Composition, arrangement et moteur musical adaptatif : originaux, écrits pour le jeu (`js/audio/`).

### Banques de sons (licences compatibles avec une exploitation commerciale)
| Instrument | Source | Auteur | Licence | Obligation |
|---|---|---|---|---|
| Piano (`audio/piano/`) | Salamander Grand Piano V3 | Alexander Holm | CC BY 3.0 | Créditer l’auteur (générique, page du jeu) |
| Violoncelles (`audio/cello/`) | VSCO-2 Community Edition | Sam Gossner / Versilian Studios | CC0 1.0 | Aucune |
| Violons (`audio/violin/`) | VSCO-2 Community Edition | Sam Gossner / Versilian Studios | CC0 1.0 | Aucune |

Les échantillons ont été retaillés, normalisés et encodés en MP3 par `scripts/tcja/prepare_samples.py`.
Réverbération : réponse impulsionnelle générée par le code. Bruitages et ambiances : synthétisés par le code (`js/audio/sfx.js`).

## Typographies
- Caveat — The Caveat Project Authors — SIL Open Font License 1.1 (`fonts/OFL-caveat.txt`)
- Cormorant Garamond — Christian Thalmann — SIL Open Font License 1.1 (`fonts/OFL-cormorant.txt`)

## Illustrations
Produites en amont (ChatGPT, d’après le catalogue `art/catalogue.json`), puis intégrées par `scripts/tcja/prepare_art.py`.
Avant une sortie commerciale : garder les conversations et les fichiers sources, vérifier les conditions d’utilisation
du service à la date de production, et s’assurer qu’aucune image ne reproduit une œuvre existante (les références
visuelles d’inspiration ne doivent jamais être jointes comme modèles à copier).
Tant qu’une illustration manque, le jeu affiche une maquette au crayon générée par le code.
